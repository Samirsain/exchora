import { Suspense } from "react";
import { connection } from "next/server";
import { prisma, isDatabaseConfigured } from "@/lib/db/prisma";
import { AdminPayoutsClient } from "@/components/admin/AdminPayoutsClient";
import { BrandLoader } from "@/components/brand/BrandLoader";
import { Card, CardContent } from "@/components/ui/card";

async function PayoutsContent() {
  await connection();
  if (!isDatabaseConfigured()) {
    return (
      <Card>
        <CardContent className="p-8 text-sm text-[#718096]">
          Connect PostgreSQL / Supabase to manage INR payouts.
        </CardContent>
      </Card>
    );
  }

  const [pendingQueue, payouts] = await Promise.all([
    prisma.exchangeRequest.findMany({
      where: {
        paymentStatus: "VERIFIED",
        payoutStatus: { in: ["NOT_STARTED", "PENDING", "PROCESSING"] },
      },
      orderBy: { createdAt: "asc" },
      include: { user: { select: { name: true, email: true } } },
    }),
    prisma.payout.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        exchangeRequest: {
          select: {
            id: true,
            referenceCode: true,
            user: { select: { name: true, email: true } },
          },
        },
        processedBy: { select: { name: true } },
      },
      take: 100,
    }),
  ]);

  return (
    <AdminPayoutsClient
      pendingQueue={pendingQueue.map((r) => ({
        id: r.id,
        referenceCode: r.referenceCode,
        usdAmount: r.usdAmount.toFixed(2),
        netInr: r.netInr.toFixed(2),
        payoutStatus: r.payoutStatus,
        beneficiarySnapshot: r.beneficiarySnapshot as Record<string, string | null> | null,
        user: r.user,
      }))}
      payouts={payouts.map((po) => ({
        id: po.id,
        payoutProvider: po.payoutProvider,
        payoutReference: po.payoutReference,
        amount: po.amount.toFixed(2),
        status: po.status,
        receiptNumber: po.receiptNumber,
        processedAt: po.processedAt ? po.processedAt.toISOString() : null,
        createdAt: po.createdAt.toISOString(),
        exchangeRequest: po.exchangeRequest,
        processedBy: po.processedBy,
      }))}
    />
  );
}

export default function AdminPayoutsPage() {
  return (
    <Suspense fallback={<BrandLoader label="Loading payout queue..." />}>
      <PayoutsContent />
    </Suspense>
  );
}

