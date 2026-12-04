import { PrismaClient, Prisma } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const adminEmail = (process.env.SEED_ADMIN_EMAIL || "admin@exchora.com").toLowerCase();
  const adminUsername = (process.env.SEED_ADMIN_USERNAME || "adminexchora").toLowerCase();
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || "exchora@0001";

  const adminHash = await bcrypt.hash(adminPassword, 12);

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
      verificationStatus: "EMAIL_VERIFIED",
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
  if (existingRates === 0) {
    await prisma.exchangeRate.create({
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
        effectiveFrom: new Date(),
        internalNote: "Standard USD-INR corridor live benchmark",
        createdById: admin.id,
      },
    });
  }

  console.log("Exchora bootstrap seed complete:", {
    admin: admin.email,
    username: admin.username,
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
