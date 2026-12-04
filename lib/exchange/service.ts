import crypto from "node:crypto";
import { FeeType, Prisma, RequestStatus } from "@prisma/client";
import { prisma, isDatabaseConfigured } from "@/lib/db/prisma";
import { calculateExchangeQuote, type RateConfigurationInput } from "@/lib/exchange/calculator";
import { DEFAULT_BRAND_CONFIG } from "@/lib/brand";
import { createNotification, notifyAllAdmins } from "@/lib/notifications/service";

export interface PublicRateDisplay {
  id: string | null;
  fromCurrency: string;
  toCurrency: string;
  rate: string;
  feeType: FeeType;
  feeValue: string;
  minAmount: string;
  maxAmount: string;
  isActive: boolean;
  isServiceEnabled: boolean;
  effectiveFrom: string;
  expiresAt: string | null;
  source: "database" | "unconfigured";
}

export async function getPlatformSettingsSafe() {
  const defaults = {
    id: "default",
    siteName: DEFAULT_BRAND_CONFIG.siteName,
    tagline: DEFAULT_BRAND_CONFIG.tagline,
    supportEmail: DEFAULT_BRAND_CONFIG.supportEmail,
    supportPhone: DEFAULT_BRAND_CONFIG.supportPhone,
    supportHours: DEFAULT_BRAND_CONFIG.supportHours,
    exchangeServiceEnabled: true,
    approvedPaymentProviders: [
      "Authorized Wire Transfer",
      "ACH Partner Settlement",
      "Partner Escrow Account",
    ],
    paymentInstructionsTemplate:
      "Transfer the exact USD amount using an approved payment partner reference. Include your Exchora Request ID in the transfer memo and upload payment confirmation proof. Settlement is verified independently before INR payout.",
    requirePaymentProof: true,
    emailNotificationsEnabled: true,
    customerNotificationsEnabled: true,
    adminNotificationsEnabled: true,
    logoUrl: DEFAULT_BRAND_CONFIG.logoUrl,
    logoDarkUrl: DEFAULT_BRAND_CONFIG.logoDarkUrl,
    logoLightUrl: DEFAULT_BRAND_CONFIG.logoLightUrl,
    faviconUrl: DEFAULT_BRAND_CONFIG.faviconUrl,
    updatedAt: new Date(),
  };

  if (!isDatabaseConfigured()) {
    return defaults;
  }

  try {
    const existing = await prisma.platformSetting.findUnique({
      where: { id: "default" },
    });
    return existing ?? defaults;
  } catch {
    return defaults;
  }
}

export async function getActiveExchangeRate(): Promise<PublicRateDisplay | null> {
  if (!isDatabaseConfigured()) {
    // Database credentials have not been connected yet; return safe demo preview so public UI renders cleanly
    return {
      id: null,
      fromCurrency: "USD",
      toCurrency: "INR",
      rate: "86.5000",
      feeType: "FIXED",
      feeValue: "100.0000",
      minAmount: "50.00",
      maxAmount: "25000.00",
      isActive: true,
      isServiceEnabled: true,
      effectiveFrom: new Date().toISOString(),
      expiresAt: null,
      source: "unconfigured",
    };
  }

  const now = new Date();
  const settings = await getPlatformSettingsSafe();

  const activeRate = await prisma.exchangeRate.findFirst({
    where: {
      fromCurrency: "USD",
      toCurrency: "INR",
      isActive: true,
      effectiveFrom: { lte: now },
      OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
    },
    orderBy: [{ effectiveFrom: "desc" }, { createdAt: "desc" }],
  });

  if (!activeRate) {
    return null;
  }

  return {
    id: activeRate.id,
    fromCurrency: activeRate.fromCurrency,
    toCurrency: activeRate.toCurrency,
    rate: activeRate.rate.toFixed(4),
    feeType: activeRate.feeType,
    feeValue: activeRate.feeValue.toFixed(4),
    minAmount: activeRate.minAmount.toFixed(2),
    maxAmount: activeRate.maxAmount.toFixed(2),
    isActive: activeRate.isActive,
    isServiceEnabled: settings.exchangeServiceEnabled && activeRate.isServiceEnabled,
    effectiveFrom: activeRate.effectiveFrom.toISOString(),
    expiresAt: activeRate.expiresAt ? activeRate.expiresAt.toISOString() : null,
    source: "database",
  };
}

export function generateRequestReference(): string {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const rand = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `EXC-${datePart}-${rand}`;
}

export async function createExchangeRequestRecord(params: {
  userId: string;
  userEmail: string;
  userName: string;
  usdAmount: string;
  beneficiaryId?: string | null;
  beneficiarySnapshot?: Prisma.InputJsonValue | null;
  customerNote?: string;
  submitImmediately: boolean;
  idempotencyKey?: string;
}) {
  if (!isDatabaseConfigured()) {
    throw new Error("DATABASE_NOT_CONFIGURED");
  }

  if (params.idempotencyKey) {
    const existing = await prisma.exchangeRequest.findUnique({
      where: { idempotencyKey: params.idempotencyKey },
    });
    if (existing && existing.userId === params.userId) {
      return existing;
    }
  }

  const activeRate = await getActiveExchangeRate();
  if (!activeRate || !activeRate.id) {
    throw new Error("No active exchange rate is currently published by the administrator.");
  }

  const rateConfig: RateConfigurationInput = {
    id: activeRate.id,
    rate: activeRate.rate,
    feeType: activeRate.feeType,
    feeValue: activeRate.feeValue,
    minAmount: activeRate.minAmount,
    maxAmount: activeRate.maxAmount,
    isActive: activeRate.isActive,
    isServiceEnabled: activeRate.isServiceEnabled,
    effectiveFrom: activeRate.effectiveFrom,
    expiresAt: activeRate.expiresAt,
  };

  // Server-side Decimal recalculation — NEVER trust client INR figures
  const calc = calculateExchangeQuote(params.usdAmount, rateConfig);
  if (!calc.valid) {
    throw new Error(calc.message);
  }

  const settings = await getPlatformSettingsSafe();
  const initialStatus: RequestStatus = params.submitImmediately
    ? "AWAITING_USD_PAYMENT"
    : "DRAFT";
  const referenceCode = generateRequestReference();

  const created = await prisma.$transaction(async (tx) => {
    const reqRecord = await tx.exchangeRequest.create({
      data: {
        referenceCode,
        userId: params.userId,
        beneficiaryId: params.beneficiaryId ?? null,
        beneficiarySnapshot: params.beneficiarySnapshot ?? Prisma.JsonNull,
        exchangeRateId: activeRate.id,
        usdAmount: new Prisma.Decimal(calc.usdAmount),
        exchangeRate: new Prisma.Decimal(calc.exchangeRate),
        feeType: calc.feeType,
        feeValue: new Prisma.Decimal(calc.feeValue),
        grossInr: new Prisma.Decimal(calc.grossInr),
        serviceFee: new Prisma.Decimal(calc.serviceFee),
        netInr: new Prisma.Decimal(calc.netInr),
        status: initialStatus,
        paymentStatus: "PENDING",
        payoutStatus: "NOT_STARTED",
        paymentInstructions: settings.paymentInstructionsTemplate,
        customerNote: params.customerNote || null,
        idempotencyKey: params.idempotencyKey || null,
        rateLockedAt: new Date(),
      },
    });

    await tx.transactionHistory.create({
      data: {
        exchangeRequestId: reqRecord.id,
        oldStatus: null,
        newStatus: initialStatus,
        changedById: params.userId,
        changedByRole: "CUSTOMER",
        note: params.submitImmediately
          ? `Request submitted and rate locked at 1 USD = ₹${calc.exchangeRate}.`
          : `Draft request saved at 1 USD = ₹${calc.exchangeRate}.`,
        visibleToCustomer: true,
      },
    });

    return reqRecord;
  });

  if (params.submitImmediately) {
    await createNotification({
      userId: params.userId,
      email: params.userEmail,
      title: `Exchange Request ${created.referenceCode} Submitted`,
      message: `Your USD ${calc.usdAmount} request is locked at ₹${calc.exchangeRate}/USD (Net INR ₹${calc.netInr}). Please follow the authorized payment instructions and submit proof.`,
      type: "EXCHANGE",
      relatedRequestId: created.id,
    });

    await notifyAllAdmins({
      title: `New Exchange Request ${created.referenceCode}`,
      message: `${params.userName} (${params.userEmail}) submitted an exchange request for $${calc.usdAmount} (Net INR ₹${calc.netInr}).`,
      relatedRequestId: created.id,
    });
  }

  return created;
}

