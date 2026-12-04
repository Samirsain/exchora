import { Suspense } from "react";
import { connection } from "next/server";
import { prisma, isDatabaseConfigured } from "@/lib/db/prisma";
import { AdminRequestsClient } from "@/components/admin/AdminRequestsClient";
import { BrandLoader } from "@/components/brand/BrandLoader";
import { Card, CardContent } from "@/components/ui/card";

async function RequestsContent() {
  await connection();
  if (!isDatabaseConfigured()) {
    return (
      <Card>
        <CardContent className="p-8 text-sm text-[#718096]">
          Connect PostgreSQL / Supabase to manage exchange requests.
        </CardContent>
      </Card>
    );
  }

  const requests = await prisma.exchangeRequest.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      user: { select: { name: true, email: true } },
    },
    take: 100,
  });

  return (
    <AdminRequestsClient
      requests={requests.map((r) => ({
        id: r.id,
        referenceCode: r.referenceCode,
        usdAmount: r.usdAmount.toFixed(2),
        exchangeRate: r.exchangeRate.toFixed(4),
        grossInr: r.grossInr.toFixed(2),
        serviceFee: r.serviceFee.toFixed(2),
        netInr: r.netInr.toFixed(2),
        status: r.status,
        paymentStatus: r.paymentStatus,
        payoutStatus: r.payoutStatus,
        adminNoteVisible: r.adminNoteVisible,
        internalNote: r.internalNote,
        createdAt: r.createdAt.toISOString(),
        user: r.user,
      }))}
    />
  );
}

export default function AdminRequestsPage() {
  return (
    <Suspense fallback={<BrandLoader label="Loading exchange requests..." />}>
      <RequestsContent />
    </Suspense>
  );
}

