import { Suspense } from "react";
import { connection } from "next/server";
import { prisma, isDatabaseConfigured } from "@/lib/db/prisma";
import { RatesManagerClient } from "@/components/admin/RatesManagerClient";
import { BrandLoader } from "@/components/brand/BrandLoader";
import { Card, CardContent } from "@/components/ui/card";

async function RatesContent() {
  await connection();
  if (!isDatabaseConfigured()) {
    return (
      <Card>
        <CardContent className="p-8 text-sm text-[#718096]">
          Connect PostgreSQL / Supabase to manage live USD/INR exchange rates.
        </CardContent>
      </Card>
    );
  }

  const [rates, settings] = await Promise.all([
    prisma.exchangeRate.findMany({
      orderBy: { createdAt: "desc" },
      include: { createdBy: { select: { name: true, email: true } } },
      take: 50,
    }),
    prisma.platformSetting.findUnique({ where: { id: "default" } }),
  ]);

  return (
    <RatesManagerClient
      exchangeServiceEnabled={settings?.exchangeServiceEnabled ?? true}
      rates={rates.map((r) => ({
        id: r.id,
        fromCurrency: r.fromCurrency,
        toCurrency: r.toCurrency,
        rate: r.rate.toFixed(4),
        feeType: r.feeType,
        feeValue: r.feeValue.toFixed(4),
        minAmount: r.minAmount.toFixed(2),
        maxAmount: r.maxAmount.toFixed(2),
        isActive: r.isActive,
        isServiceEnabled: r.isServiceEnabled,
        effectiveFrom: r.effectiveFrom.toISOString(),
        expiresAt: r.expiresAt ? r.expiresAt.toISOString() : null,
        internalNote: r.internalNote,
        createdBy: r.createdBy,
        createdAt: r.createdAt.toISOString(),
      }))}
    />
  );
}

export default function AdminExchangeRatesPage() {
  return (
    <Suspense fallback={<BrandLoader label="Loading exchange rates..." />}>
      <RatesContent />
    </Suspense>
  );
}

