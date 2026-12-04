import { Suspense } from "react";
import { connection } from "next/server";
import { prisma, isDatabaseConfigured } from "@/lib/db/prisma";
import { AdminCustomersClient } from "@/components/admin/AdminCustomersClient";
import { BrandLoader } from "@/components/brand/BrandLoader";
import { Card, CardContent } from "@/components/ui/card";

async function CustomersContent() {
  await connection();
  if (!isDatabaseConfigured()) {
    return (
      <Card>
        <CardContent className="p-8 text-sm text-[#718096]">
          Connect PostgreSQL / Supabase to manage customer accounts and transfer records.
        </CardContent>
      </Card>
    );
  }

  const customers = await prisma.user.findMany({
    where: { role: "CUSTOMER" },
    orderBy: { createdAt: "desc" },
    include: {
      _count: { select: { exchangeRequests: true } },
      exchangeRequests: { orderBy: { createdAt: "desc" }, take: 5 },
    },
    take: 100,
  });

  const enriched = customers.map((c) => ({
    id: c.id,
    name: c.name,
    email: c.email,
    phone: c.phone,
    accountStatus: c.accountStatus,
    restrictionsNote: c.restrictionsNote,
    createdAt: c.createdAt.toISOString(),
    requestCount: c._count.exchangeRequests,
    recentRequests: c.exchangeRequests.map((r) => ({
      id: r.id,
      referenceCode: r.referenceCode,
      usdAmount: r.usdAmount.toFixed(2),
      netInr: r.netInr.toFixed(2),
      status: r.status,
      createdAt: r.createdAt.toISOString(),
    })),
  }));

  return <AdminCustomersClient customers={enriched} />;
}

export default function AdminCustomersPage() {
  return (
    <Suspense fallback={<BrandLoader label="Loading customer registry..." />}>
      <CustomersContent />
    </Suspense>
  );
}

