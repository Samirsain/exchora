import { describe, expect, it } from "vitest";
import * as OTPAuth from "otpauth";
import { canCustomerCancel, canTransitionStatus } from "@/lib/auth/permissions";
import { encryptSensitive, decryptSensitive, maskAccountNumber } from "@/lib/security/crypto";
import { generateTotpSetup, verifyTotpCode } from "@/lib/auth/totp";
import {
  beneficiarySchema,
  createExchangeRequestSchema,
  loginSchema,
  registerSchema,
} from "@/lib/validations/schemas";

describe("Permissions, Crypto, 2FA, and Validation", () => {
  it("enforces valid request lifecycle transitions", () => {
    expect(canTransitionStatus("SUBMITTED", "AWAITING_USD_PAYMENT")).toBe(true);
    expect(canTransitionStatus("PAYMENT_VERIFIED", "PROCESSING_INR_PAYOUT")).toBe(true);
    expect(canTransitionStatus("SUBMITTED", "COMPLETED")).toBe(false);
    expect(canTransitionStatus("COMPLETED", "CANCELLED")).toBe(false);
  });

  it("permits customer cancellation only prior to payment submission", () => {
    expect(canCustomerCancel("DRAFT")).toBe(true);
    expect(canCustomerCancel("AWAITING_USD_PAYMENT")).toBe(true);
    expect(canCustomerCancel("UNDER_VERIFICATION")).toBe(false);
    expect(canCustomerCancel("COMPLETED")).toBe(false);
  });

  it("encrypts and decrypts sensitive strings with AES-256-GCM", () => {
    const raw = "50100492817419";
    const cipher = encryptSensitive(raw);
    expect(cipher).not.toContain(raw);
    expect(decryptSensitive(cipher)).toBe(raw);
    expect(maskAccountNumber(raw)).toBe("••••••••••7419");
  });

  it("generates and validates RFC 6238 TOTP codes", () => {
    const setup = generateTotpSetup("admin@exchora.com");
    const totp = new OTPAuth.TOTP({
      issuer: "Exchora",
      algorithm: "SHA1",
      digits: 6,
      period: 30,
      secret: OTPAuth.Secret.fromBase32(setup.base32Secret),
    });
    const code = totp.generate();
    expect(verifyTotpCode(setup.base32Secret, code)).toBe(true);
    expect(verifyTotpCode(setup.base32Secret, "000000")).toBe(false);
  });

  it("strips or rejects client-supplied INR fields in exchange request schema", () => {
    const parsed = createExchangeRequestSchema.parse({
      usdAmount: 100,
      netInr: 999999,
      exchangeRate: 150,
    });
    expect(parsed).not.toHaveProperty("netInr");
    expect(parsed).not.toHaveProperty("exchangeRate");
    expect(parsed.usdAmount).toBe("100");
  });

  it("validates strong password & terms acceptance during registration", () => {
    const bad = registerSchema.safeParse({
      name: "Test User",
      email: "user@example.com",
      phone: "+919876543210",
      password: "weak",
      confirmPassword: "weak",
      termsAccepted: false,
    });
    expect(bad.success).toBe(false);

    const good = registerSchema.safeParse({
      name: "Test User",
      email: "user@example.com",
      phone: "+91 98765-43210",
      password: "StrongPassword!2026",
      confirmPassword: "StrongPassword!2026",
      termsAccepted: true,
    });
    expect(good.success).toBe(true);
    if (good.success) {
      expect(good.data.phone).toBe("+919876543210");
    }
  });

  it("accepts either email or user ID in loginSchema", () => {
    expect(
      loginSchema.safeParse({ email: "adminexchora", password: "exchora@0001" }).success
    ).toBe(true);
    expect(
      loginSchema.safeParse({ email: "user@example.com", password: "secret" }).success
    ).toBe(true);
  });

  it("normalizes spaces and hyphens in mobile-entered beneficiary account numbers", () => {
    const parsed = beneficiarySchema.safeParse({
      accountHolderName: "Rohan Deshmukh",
      bankName: "HDFC Bank",
      accountNumber: "5010 0492 8174 19",
      ifscCode: "hdfc0001234",
      upiId: "",
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.accountNumber).toBe("50100492817419");
      expect(parsed.data.ifscCode).toBe("HDFC0001234");
    }
  });
});

