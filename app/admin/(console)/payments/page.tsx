import { Suspense } from "react";
import { connection } from "next/server";
import { prisma, isDatabaseConfigured } from "@/lib/db/prisma";
import { getPrivateDocumentUrl } from "@/lib/storage/documents";
import { AdminPaymentsClient } from "@/components/admin/AdminPaymentsClient";
import { BrandLoader } from "@/components/brand/BrandLoader";
import { Card, CardContent } from "@/components/ui/card";

async function PaymentsContent() {
  await connection();
  if (!isDatabaseConfigured()) {
    return (
      <Card>
        <CardContent className="p-8 text-sm text-[#718096]">
          Connect PostgreSQL / Supabase to review payment verifications.
        </CardContent>
      </Card>
    );
  }

  const payments = await prisma.payment.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      exchangeRequest: {
        select: {
          id: true,
          referenceCode: true,
          user: { select: { name: true, email: true } },
        },
      },
    },
    take: 100,
  });

  const enriched = await Promise.all(
    payments.map(async (p) => ({
      id: p.id,
      paymentProvider: p.paymentProvider,
      paymentReference: p.paymentReference,
      amount: p.amount.toFixed(2),
      proofSignedUrl: p.proofUrl ? await getPrivateDocumentUrl(p.proofUrl) : null,
      verificationStatus: p.verificationStatus,
      providerRecordNote: p.providerRecordNote,
      rejectionReason: p.rejectionReason,
      createdAt: p.createdAt.toISOString(),
      exchangeRequest: p.exchangeRequest,
    }))
  );

  return <AdminPaymentsClient payments={enriched} />;
}

export default function AdminPaymentsPage() {
  return (
    <Suspense fallback={<BrandLoader label="Loading payment verifications..." />}>
      <PaymentsContent />
    </Suspense>
  );
}

