import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { prisma, isDatabaseConfigured } from "@/lib/db/prisma";
import { getCurrentSession } from "@/lib/auth/session";
import { ProfileClient } from "@/components/dashboard/ProfileClient";
import { BrandLoader } from "@/components/brand/BrandLoader";
import { Card, CardContent } from "@/components/ui/card";

async function ProfileContent() {
  await connection();
  if (!isDatabaseConfigured()) {
    return (
      <Card>
        <CardContent className="p-8 text-sm text-[#718096]">
          Connect PostgreSQL / Supabase in .env to manage your profile and KYC verification.
        </CardContent>
      </Card>
    );
  }

  const session = await getCurrentSession();
  if (!session) redirect("/login");

  const [user, kycRecords, beneficiaries, sessions] = await Promise.all([
    prisma.user.findUnique({
      where: { id: session.id },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        verificationStatus: true,
        accountStatus: true,
        emailVerifiedAt: true,
        twoFactorEnabled: true,
      },
    }),
    prisma.kycRecord.findMany({
      where: { userId: session.id },
      orderBy: { submittedAt: "desc" },
    }),
    prisma.beneficiary.findMany({
      where: { userId: session.id },
      orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }],
    }),
    prisma.userSession.findMany({
      where: { userId: session.id, revokedAt: null, expiresAt: { gt: new Date() } },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  if (!user) redirect("/login");

  return (
    <ProfileClient
      user={{
        ...user,
        emailVerifiedAt: user.emailVerifiedAt ? user.emailVerifiedAt.toISOString() : null,
      }}
      kycRecords={kycRecords.map((k) => ({
        id: k.id,
        documentType: k.documentType,
        documentNumberLast4: k.documentNumberLast4,
        status: k.status,
        reviewNote: k.reviewNote,
        submittedAt: k.submittedAt.toISOString(),
      }))}
      beneficiaries={beneficiaries.map((b) => ({
        id: b.id,
        accountHolderName: b.accountHolderName,
        bankName: b.bankName,
        accountNumberMasked: b.accountNumberMasked,
        ifscCode: b.ifscCode,
        upiId: b.upiId,
        isDefault: b.isDefault,
      }))}
      sessions={sessions.map((s) => ({
        id: s.id,
        userAgent: s.userAgent,
        ipAddress: s.ipAddress,
        rememberMe: s.rememberMe,
        createdAt: s.createdAt.toISOString(),
        expiresAt: s.expiresAt.toISOString(),
      }))}
    />
  );
}

export default function ProfilePage() {
  return (
    <Suspense fallback={<BrandLoader label="Loading account profile..." />}>
      <ProfileContent />
    </Suspense>
  );
}

