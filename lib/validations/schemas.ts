import { z } from "zod";

export const passwordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters.")
  .max(72, "Password must be 72 characters or fewer.")
  .regex(/[A-Z]/, "Password must contain at least one uppercase letter.")
  .regex(/[a-z]/, "Password must contain at least one lowercase letter.")
  .regex(/[0-9]/, "Password must contain at least one number.")
  .regex(/[^A-Za-z0-9]/, "Password must contain at least one special character.");

export const registerSchema = z
  .object({
    name: z.string().trim().min(2, "Full name is required.").max(100),
    email: z.string().trim().toLowerCase().email("Enter a valid email address."),
    phone: z
      .string()
      .trim()
      .transform((v) => v.replace(/[\s\-().]/g, "").replace(/^00/, "+"))
      .pipe(
        z
          .string()
          .regex(
            /^\+?[0-9]{8,15}$/,
            "Enter a valid mobile number (8–15 digits, e.g. +919876543210)."
          )
      ),
    password: passwordSchema,
    confirmPassword: z.string(),
    termsAccepted: z.literal(true, {
      error: "You must accept the Terms and Conditions.",
    }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().min(3, "Enter your email or user ID.").max(120),
  password: z.string().min(1, "Password is required."),
  rememberMe: z.boolean().optional().default(false),
  totpCode: z.string().trim().optional(),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address."),
});

export const resetPasswordSchema = z
  .object({
    token: z.string().min(16, "Reset token is required."),
    password: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export const beneficiarySchema = z.object({
  accountHolderName: z.string().trim().min(2, "Account holder name is required.").max(120),
  bankName: z.string().trim().min(2, "Bank name is required.").max(120),
  accountNumber: z
    .string()
    .trim()
    .regex(/^\d{6,20}$/, "Enter a valid bank account number (6–20 digits)."),
  ifscCode: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{4}0[A-Z0-9]{6}$/, "Enter a valid 11-character IFSC code (e.g. HDFC0001234)."),
  upiId: z
    .string()
    .trim()
    .max(80)
    .optional()
    .or(z.literal("")),
  isDefault: z.boolean().optional().default(false),
});

export const createExchangeRequestSchema = z.object({
  usdAmount: z.union([z.number(), z.string()]).transform((val) => String(val).trim()),
  beneficiaryId: z.string().cuid().optional().nullable(),
  newBeneficiary: beneficiarySchema.optional().nullable(),
  customerNote: z.string().trim().max(500).optional().default(""),
  submitImmediately: z.boolean().optional().default(true),
  idempotencyKey: z.string().trim().min(8).max(128).optional(),
});

export const submitPaymentSchema = z.object({
  paymentProvider: z.string().trim().min(2, "Payment provider is required.").max(100),
  paymentReference: z.string().trim().min(3, "Payment reference is required.").max(120),
  amountUsd: z.union([z.number(), z.string()]).transform((val) => String(val).trim()),
  proofUrl: z.string().trim().min(1).max(500).optional().nullable(),
  proofFileName: z.string().trim().max(255).optional().nullable(),
  proofMimeType: z.string().trim().max(100).optional().nullable(),
  idempotencyKey: z.string().trim().min(8).max(128).optional(),
});

export const createExchangeRateSchema = z
  .object({
    rate: z.coerce.number().positive("Rate must be greater than 0.").max(500),
    feeType: z.enum(["FIXED", "PERCENTAGE"]),
    feeValue: z.coerce.number().min(0, "Fee cannot be negative.").max(50000),
    minAmount: z.coerce.number().positive("Minimum amount must be greater than 0."),
    maxAmount: z.coerce.number().positive("Maximum amount must be greater than 0."),
    effectiveFrom: z.string().datetime().optional(),
    expiresAt: z.string().datetime().optional().nullable(),
    isActive: z.boolean().default(true),
    isServiceEnabled: z.boolean().default(true),
    internalNote: z.string().trim().max(500).optional().default(""),
  })
  .refine((d) => d.maxAmount >= d.minAmount, {
    message: "Maximum amount must be greater than or equal to minimum amount.",
    path: ["maxAmount"],
  })
  .refine((d) => (d.feeType === "PERCENTAGE" ? d.feeValue <= 25 : true), {
    message: "Percentage fee cannot exceed 25%.",
    path: ["feeValue"],
  });

export const adminRequestUpdateSchema = z.object({
  status: z.enum([
    "DRAFT",
    "SUBMITTED",
    "AWAITING_USD_PAYMENT",
    "PAYMENT_SUBMITTED",
    "UNDER_VERIFICATION",
    "PAYMENT_VERIFIED",
    "PROCESSING_INR_PAYOUT",
    "COMPLETED",
    "REJECTED",
    "CANCELLED",
    "REFUND_PENDING",
    "REFUNDED",
  ]),
  adminNoteVisible: z.string().trim().max(1000).optional().nullable(),
  internalNote: z.string().trim().max(1000).optional().nullable(),
  paymentInstructions: z.string().trim().max(2000).optional().nullable(),
  note: z.string().trim().max(1000).optional(),
});

export const verifyPaymentSchema = z.object({
  paymentId: z.string().cuid(),
  action: z.enum(["VERIFY", "REJECT"]),
  providerRecordNote: z.string().trim().min(3, "Verification record note is required.").max(1000),
  rejectionReason: z.string().trim().max(500).optional(),
  idempotencyKey: z.string().trim().min(8).max(128).optional(),
});

export const processPayoutSchema = z.object({
  exchangeRequestId: z.string().cuid(),
  payoutProvider: z.string().trim().min(2, "Payout provider is required.").max(100),
  payoutReference: z.string().trim().max(120).optional(),
  status: z.enum(["PENDING", "PROCESSING", "COMPLETED", "FAILED"]),
  notes: z.string().trim().max(1000).optional(),
  idempotencyKey: z.string().trim().min(8).max(128).optional(),
});

export const initiateRefundSchema = z.object({
  exchangeRequestId: z.string().cuid(),
  reason: z.string().trim().min(4, "Refund reason is required.").max(500),
  amountUsd: z.coerce.number().positive(),
  refundReference: z.string().trim().max(120).optional(),
  status: z.enum(["INITIATED", "PROCESSING", "COMPLETED", "REJECTED"]).default("INITIATED"),
  notes: z.string().trim().max(1000).optional(),
});

export const profileUpdateSchema = z.object({
  name: z.string().trim().min(2).max(100),
  phone: z
    .string()
    .trim()
    .regex(/^\+?[1-9]\d{7,14}$/, "Enter a valid mobile number."),
});

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1),
    newPassword: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    message: "New passwords do not match.",
    path: ["confirmPassword"],
  });

export const supportTicketSchema = z.object({
  name: z.string().trim().min(2, "Name is required.").max(100),
  email: z.string().trim().toLowerCase().email("Valid email is required."),
  subject: z.string().trim().min(3, "Subject is required.").max(150),
  message: z.string().trim().min(10, "Message must be at least 10 characters.").max(2000),
});

export const adminCustomerActionSchema = z.object({
  accountStatus: z.enum(["ACTIVE", "SUSPENDED", "RESTRICTED"]).optional(),
  verificationStatus: z
    .enum(["UNVERIFIED", "EMAIL_VERIFIED", "KYC_PENDING", "KYC_VERIFIED", "KYC_REJECTED"])
    .optional(),
  restrictionsNote: z.string().trim().max(500).optional().nullable(),
  kycRecordId: z.string().cuid().optional(),
  kycReviewNote: z.string().trim().max(500).optional(),
});

export const platformSettingsSchema = z.object({
  siteName: z.string().trim().min(2).max(60),
  tagline: z.string().trim().min(4).max(160),
  supportEmail: z.string().trim().email(),
  supportPhone: z.string().trim().min(5).max(40),
  supportHours: z.string().trim().min(4).max(100),
  exchangeServiceEnabled: z.boolean(),
  approvedPaymentProviders: z.array(z.string().trim().min(2).max(80)).min(1),
  paymentInstructionsTemplate: z.string().trim().min(10).max(2000),
  requirePaymentProof: z.boolean(),
  emailNotificationsEnabled: z.boolean(),
  customerNotificationsEnabled: z.boolean(),
  adminNotificationsEnabled: z.boolean(),
  logoUrl: z.string().trim().min(1).max(300).optional(),
  logoDarkUrl: z.string().trim().min(1).max(300).optional(),
  logoLightUrl: z.string().trim().min(1).max(300).optional(),
  faviconUrl: z.string().trim().min(1).max(300).optional(),
});

