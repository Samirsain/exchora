import { Suspense } from "react";
import { connection } from "next/server";
import { prisma, isDatabaseConfigured } from "@/lib/db/prisma";
import { getPrivateDocumentUrl } from "@/lib/storage/documents";
import { AdminCustomersClient } from "@/components/admin/AdminCustomersClient";
import { BrandLoader } from "@/components/brand/BrandLoader";
import { Card, CardContent } from "@/components/ui/card";

async function CustomersContent() {
  await connection();
  if (!isDatabaseConfigured()) {
    return (
      <Card>
        <CardContent className="p-8 text-sm text-[#718096]">
          Connect PostgreSQL / Supabase to manage customer accounts and KYC records.
        </CardContent>
      </Card>
    );
  }

  const customers = await prisma.user.findMany({
    where: { role: "CUSTOMER" },
    orderBy: { createdAt: "desc" },
    include: {
      _count: { select: { exchangeRequests: true } },
      kycRecords: { orderBy: { submittedAt: "desc" }, take: 3 },
      exchangeRequests: { orderBy: { createdAt: "desc" }, take: 5 },
    },
    take: 100,
  });

  const enriched = await Promise.all(
    customers.map(async (c) => ({
      id: c.id,
      name: c.name,
      email: c.email,
      phone: c.phone,
      verificationStatus: c.verificationStatus,
      accountStatus: c.accountStatus,
      restrictionsNote: c.restrictionsNote,
      createdAt: c.createdAt.toISOString(),
      requestCount: c._count.exchangeRequests,
      kycRecords: await Promise.all(
        c.kycRecords.map(async (k) => ({
          id: k.id,
          documentType: k.documentType,
          documentNumberLast4: k.documentNumberLast4,
          documentSignedUrl: await getPrivateDocumentUrl(k.documentStoragePath),
          status: k.status,
          submittedAt: k.submittedAt.toISOString(),
        }))
      ),
      recentRequests: c.exchangeRequests.map((r) => ({
        id: r.id,
        referenceCode: r.referenceCode,
        usdAmount: r.usdAmount.toFixed(2),
        netInr: r.netInr.toFixed(2),
        status: r.status,
        createdAt: r.createdAt.toISOString(),
      })),
    }))
  );

  return <AdminCustomersClient customers={enriched} />;
}

export default function AdminCustomersPage() {
  return (
    <Suspense fallback={<BrandLoader label="Loading customer registry..." />}>
      <CustomersContent />
    </Suspense>
  );
}

