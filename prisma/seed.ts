import { PrismaClient, Prisma } from "@prisma/client";
import bcrypt from "bcryptjs";
import { encryptSensitive, maskAccountNumber } from "../lib/security/crypto";

const prisma = new PrismaClient();

async function main() {
  const adminEmail = (process.env.SEED_ADMIN_EMAIL || "admin@exchora.com").toLowerCase();
  const adminUsername = (process.env.SEED_ADMIN_USERNAME || "adminexchora").toLowerCase();
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || "exchora@0001";
  const customerEmail = (process.env.SEED_CUSTOMER_EMAIL || "customer@exchora.com").toLowerCase();
  const customerPassword = process.env.SEED_CUSTOMER_PASSWORD || "CustomerExchora!2026";

  const adminHash = await bcrypt.hash(adminPassword, 12);
  const customerHash = await bcrypt.hash(customerPassword, 12);

  const admin = await prisma.user.upsert({
    where: { email: adminEmail },
    update: {
      username: adminUsername,
    },
    create: {
      name: "Exchora Treasury Admin",
      username: adminUsername,
      email: adminEmail,
      phone: "+18005550194",
      passwordHash: adminHash,
      role: "ADMIN",
      verificationStatus: "KYC_VERIFIED",
      accountStatus: "ACTIVE",
      emailVerifiedAt: new Date(),
      termsAcceptedAt: new Date(),
    },
  });

  const customer = await prisma.user.upsert({
    where: { email: customerEmail },
    update: {},
    create: {
      name: "Aarav Mehta",
      email: customerEmail,
      phone: "+919820012345",
      passwordHash: customerHash,
      role: "CUSTOMER",
      verificationStatus: "KYC_VERIFIED",
      accountStatus: "ACTIVE",
      emailVerifiedAt: new Date(),
      termsAcceptedAt: new Date(),
    },
  });

  await prisma.platformSetting.upsert({
    where: { id: "default" },
    update: {},
    create: {
      id: "default",
      siteName: "Exchora",
      tagline: "Your Dollars. Your Rupees. Simplified.",
      supportEmail: "support@exchora.com",
      supportPhone: "+1 (800) 555-0194",
      supportHours: "Mon–Sat, 9:00 AM – 8:00 PM IST",
      exchangeServiceEnabled: true,
      approvedPaymentProviders: [
        "Authorized Wire Transfer",
        "ACH Partner Settlement",
        "Partner Escrow Account",
      ],
      paymentInstructionsTemplate:
        "Transfer the exact USD amount through your approved partner settlement rail. Include your Exchora Request ID in the transfer memo and upload payment confirmation proof. Settlement is independently verified prior to INR payout.",
      requirePaymentProof: true,
      emailNotificationsEnabled: true,
      customerNotificationsEnabled: true,
      adminNotificationsEnabled: true,
      logoUrl: "/brand/logo.svg",
      logoDarkUrl: "/brand/logo-dark.svg",
      logoLightUrl: "/brand/logo-light.svg",
      faviconUrl: "/brand/favicon.svg",
      updatedById: admin.id,
    },
  });

  const existingRates = await prisma.exchangeRate.count();
  let activeRateId: string;
  if (existingRates === 0) {
    // Historical superseded rate
    await prisma.exchangeRate.create({
      data: {
        fromCurrency: "USD",
        toCurrency: "INR",
        rate: new Prisma.Decimal("85.8000"),
        feeType: "FIXED",
        feeValue: new Prisma.Decimal("125.0000"),
        minAmount: new Prisma.Decimal("50.00"),
        maxAmount: new Prisma.Decimal("25000.00"),
        isActive: false,
        isServiceEnabled: true,
        effectiveFrom: new Date(Date.now() - 14 * 86400_000),
        expiresAt: new Date(Date.now() - 5 * 86400_000),
        internalNote: "Prior settlement window benchmark",
        createdById: admin.id,
      },
    });

    const active = await prisma.exchangeRate.create({
      data: {
        fromCurrency: "USD",
        toCurrency: "INR",
        rate: new Prisma.Decimal("86.5000"),
        feeType: "FIXED",
        feeValue: new Prisma.Decimal("100.0000"),
        minAmount: new Prisma.Decimal("50.00"),
        maxAmount: new Prisma.Decimal("25000.00"),
        isActive: true,
        isServiceEnabled: true,
        effectiveFrom: new Date(Date.now() - 5 * 86400_000),
        internalNote: "Standard USD-INR corridor live benchmark",
        createdById: admin.id,
      },
    });
    activeRateId = active.id;
  } else {
    const active = await prisma.exchangeRate.findFirst({
      where: { isActive: true },
      orderBy: { createdAt: "desc" },
    });
    activeRateId = active?.id || "";
  }

  let beneficiary = await prisma.beneficiary.findFirst({
    where: { userId: customer.id },
  });
  if (!beneficiary) {
    beneficiary = await prisma.beneficiary.create({
      data: {
        userId: customer.id,
        accountHolderName: "Aarav Mehta",
        bankName: "HDFC Bank",
        accountNumberMasked: maskAccountNumber("50100492817419"),
        accountNumberEncrypted: encryptSensitive("50100492817419"),
        ifscCode: "HDFC0001234",
        upiId: "aarav.mehta@okhdfcbank",
        isDefault: true,
      },
    });
  }

  const reqCount = await prisma.exchangeRequest.count();
  if (reqCount === 0) {
    // 1. Completed historical transaction retaining older locked rate 85.80
    const completedReq = await prisma.exchangeRequest.create({
      data: {
        referenceCode: "EXC-20261128-9A4F12",
        userId: customer.id,
        beneficiaryId: beneficiary.id,
        beneficiarySnapshot: {
          accountHolderName: beneficiary.accountHolderName,
          bankName: beneficiary.bankName,
          accountNumberMasked: beneficiary.accountNumberMasked,
          ifscCode: beneficiary.ifscCode,
        },
        usdAmount: new Prisma.Decimal("500.00"),
        exchangeRate: new Prisma.Decimal("85.8000"),
        feeType: "FIXED",
        feeValue: new Prisma.Decimal("125.0000"),
        grossInr: new Prisma.Decimal("42900.00"),
        serviceFee: new Prisma.Decimal("125.00"),
        netInr: new Prisma.Decimal("42775.00"),
        status: "COMPLETED",
        paymentStatus: "VERIFIED",
        payoutStatus: "COMPLETED",
        adminNoteVisible: "USD settlement confirmed and INR payout credited via IMPS.",
        rateLockedAt: new Date(Date.now() - 6 * 86400_000),
        createdAt: new Date(Date.now() - 6 * 86400_000),
      },
    });

    await prisma.payment.create({
      data: {
        exchangeRequestId: completedReq.id,
        paymentProvider: "Authorized Wire Transfer",
        paymentReference: "WIRE-US-8841209",
        amount: new Prisma.Decimal("500.00"),
        verificationStatus: "VERIFIED",
        providerRecordNote: "Matched against authorized partner settlement ledger #SET-2091.",
        verifiedById: admin.id,
        verifiedAt: new Date(Date.now() - 5 * 86400_000),
      },
    });

    await prisma.payout.create({
      data: {
        exchangeRequestId: completedReq.id,
        payoutProvider: "Authorized Partner IMPS/NEFT",
        payoutReference: "UTR-IN-4482019283",
        amount: new Prisma.Decimal("42775.00"),
        status: "COMPLETED",
        receiptNumber: "RCP-20261129-001",
        notes: "Credited to HDFC Bank account ending 7419.",
        processedById: admin.id,
        processedAt: new Date(Date.now() - 5 * 86400_000),
      },
    });

    await prisma.transactionHistory.createMany({
      data: [
        {
          exchangeRequestId: completedReq.id,
          oldStatus: null,
          newStatus: "SUBMITTED",
          changedById: customer.id,
          changedByRole: "CUSTOMER",
          note: "Request submitted at locked rate ₹85.8000/USD.",
          createdAt: new Date(Date.now() - 6 * 86400_000),
        },
        {
          exchangeRequestId: completedReq.id,
          oldStatus: "SUBMITTED",
          newStatus: "PAYMENT_VERIFIED",
          changedById: admin.id,
          changedByRole: "ADMIN",
          note: "USD settlement verified against partner ledger.",
          createdAt: new Date(Date.now() - 5 * 86400_000 - 3600_000),
        },
        {
          exchangeRequestId: completedReq.id,
          oldStatus: "PAYMENT_VERIFIED",
          newStatus: "COMPLETED",
          changedById: admin.id,
          changedByRole: "ADMIN",
          note: "INR payout completed (UTR-IN-4482019283).",
          createdAt: new Date(Date.now() - 5 * 86400_000),
        },
      ],
    });

    // 2. Under Verification request at current 86.50 rate
    const pendingReq = await prisma.exchangeRequest.create({
      data: {
        referenceCode: "EXC-20261203-7C1D84",
        userId: customer.id,
        beneficiaryId: beneficiary.id,
        beneficiarySnapshot: {
          accountHolderName: beneficiary.accountHolderName,
          bankName: beneficiary.bankName,
          accountNumberMasked: beneficiary.accountNumberMasked,
          ifscCode: beneficiary.ifscCode,
        },
        exchangeRateId: activeRateId || null,
        usdAmount: new Prisma.Decimal("1000.00"),
        exchangeRate: new Prisma.Decimal("86.5000"),
        feeType: "FIXED",
        feeValue: new Prisma.Decimal("100.0000"),
        grossInr: new Prisma.Decimal("86500.00"),
        serviceFee: new Prisma.Decimal("100.00"),
        netInr: new Prisma.Decimal("86400.00"),
        status: "UNDER_VERIFICATION",
        paymentStatus: "SUBMITTED",
        payoutStatus: "NOT_STARTED",
        adminNoteVisible: "Payment proof received. Reconciling settlement with partner.",
        rateLockedAt: new Date(Date.now() - 86400_000),
        createdAt: new Date(Date.now() - 86400_000),
      },
    });

    await prisma.payment.create({
      data: {
        exchangeRequestId: pendingReq.id,
        paymentProvider: "ACH Partner Settlement",
        paymentReference: "ACH-7710391",
        amount: new Prisma.Decimal("1000.00"),
        verificationStatus: "SUBMITTED",
      },
    });

    await prisma.transactionHistory.createMany({
      data: [
        {
          exchangeRequestId: pendingReq.id,
          oldStatus: null,
          newStatus: "AWAITING_USD_PAYMENT",
          changedById: customer.id,
          changedByRole: "CUSTOMER",
          note: "Request submitted at locked rate ₹86.5000/USD.",
          createdAt: new Date(Date.now() - 86400_000),
        },
        {
          exchangeRequestId: pendingReq.id,
          oldStatus: "AWAITING_USD_PAYMENT",
          newStatus: "UNDER_VERIFICATION",
          changedById: customer.id,
          changedByRole: "CUSTOMER",
          note: "Payment reference ACH-7710391 submitted for verification.",
          createdAt: new Date(Date.now() - 43200_000),
        },
      ],
    });

    await prisma.notification.create({
      data: {
        userId: customer.id,
        title: "Welcome to Exchora",
        message: "Your verified USD-to-INR corridor account is ready. Track locked quotes and verified payouts from your dashboard.",
        type: "ACCOUNT",
      },
    });
  }

  console.log("Exchora seed complete:", {
    admin: admin.email,
    customer: customer.email,
  });
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

