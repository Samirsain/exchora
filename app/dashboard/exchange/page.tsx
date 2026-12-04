import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { prisma, isDatabaseConfigured } from "@/lib/db/prisma";
import { getCurrentSession } from "@/lib/auth/session";
import { getActiveExchangeRate } from "@/lib/exchange/service";
import { CreateExchangeForm } from "@/components/dashboard/CreateExchangeForm";
import { BrandLoader } from "@/components/brand/BrandLoader";
import { Card, CardContent } from "@/components/ui/card";

async function ExchangePageContent({
  searchParams,
}: {
  searchParams: Promise<{ usd?: string }>;
}) {
  await connection();
  if (!isDatabaseConfigured()) {
    return (
      <Card>
        <CardContent className="p-8 text-sm text-[#718096]">
          Database configuration is required before creating live exchange requests.
        </CardContent>
      </Card>
    );
  }

  const user = await getCurrentSession();
  if (!user) redirect("/login");

  const [params, rateData, beneficiaries] = await Promise.all([
    searchParams,
    getActiveExchangeRate(),
    prisma.beneficiary.findMany({
      where: { userId: user.id },
      orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }],
      select: {
        id: true,
        accountHolderName: true,
        bankName: true,
        accountNumberMasked: true,
        ifscCode: true,
        upiId: true,
        isDefault: true,
      },
    }),
  ]);

  return (
    <CreateExchangeForm
      initialUsd={params.usd}
      rateData={rateData}
      beneficiaries={beneficiaries}
    />
  );
}

export default function NewExchangePage({
  searchParams,
}: {
  searchParams: Promise<{ usd?: string }>;
}) {
  return (
    <Suspense fallback={<BrandLoader label="Preparing exchange quote..." />}>
      <ExchangePageContent searchParams={searchParams} />
    </Suspense>
  );
}

