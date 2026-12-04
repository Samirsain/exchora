import { Suspense } from "react";
import { connection } from "next/server";
import { notFound, redirect } from "next/navigation";
import { prisma, isDatabaseConfigured } from "@/lib/db/prisma";
import { getCurrentSession } from "@/lib/auth/session";
import { getPlatformSettingsSafe } from "@/lib/exchange/service";
import { getPrivateDocumentUrl } from "@/lib/storage/documents";
import { TransactionDetailClient } from "@/components/dashboard/TransactionDetailClient";
import { BrandLoader } from "@/components/brand/BrandLoader";
import { Card, CardContent } from "@/components/ui/card";

async function TransactionDetailContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await connection();
  if (!isDatabaseConfigured()) {
    return (
      <Card>
        <CardContent className="p-8 text-sm text-[#718096]">
          Database not configured.
        </CardContent>
      </Card>
    );
  }

  const user = await getCurrentSession();
  if (!user) redirect("/login");

  const { id } = await params;
  const [record, settings] = await Promise.all([
    prisma.exchangeRequest.findUnique({
      where: { id },
      include: {
        payments: { orderBy: { createdAt: "desc" } },
        payouts: { orderBy: { createdAt: "desc" } },
        history: {
          where: { visibleToCustomer: true },
          orderBy: { createdAt: "asc" },
        },
      },
    }),
    getPlatformSettingsSafe(),
  ]);

  if (!record || (record.userId !== user.id && user.role !== "ADMIN")) {
    notFound();
  }

  const paymentsWithUrls = await Promise.all(
    record.payments.map(async (p) => ({
      id: p.id,
      paymentProvider: p.paymentProvider,
      paymentReference: p.paymentReference,
      amount: p.amount.toFixed(2),
      proofFileName: p.proofFileName,
      proofSignedUrl: p.proofUrl ? await getPrivateDocumentUrl(p.proofUrl) : null,
      verificationStatus: p.verificationStatus,
      rejectionReason: p.rejectionReason,
      createdAt: p.createdAt.toISOString(),
    }))
  );

  return (
    <TransactionDetailClient
      approvedProviders={settings.approvedPaymentProviders}
      request={{
        id: record.id,
        referenceCode: record.referenceCode,
        usdAmount: record.usdAmount.toFixed(2),
        exchangeRate: record.exchangeRate.toFixed(4),
        grossInr: record.grossInr.toFixed(2),
        serviceFee: record.serviceFee.toFixed(2),
        netInr: record.netInr.toFixed(2),
        feeType: record.feeType,
        status: record.status,
        paymentStatus: record.paymentStatus,
        payoutStatus: record.payoutStatus,
        paymentInstructions: record.paymentInstructions,
        adminNoteVisible: record.adminNoteVisible,
        customerNote: record.customerNote,
        beneficiarySnapshot: record.beneficiarySnapshot as Record<string, string | null> | null,
        rateLockedAt: record.rateLockedAt.toISOString(),
        createdAt: record.createdAt.toISOString(),
        payments: paymentsWithUrls,
        payouts: record.payouts.map((po) => ({
          id: po.id,
          payoutProvider: po.payoutProvider,
          payoutReference: po.payoutReference,
          amount: po.amount.toFixed(2),
          status: po.status,
          receiptNumber: po.receiptNumber,
          processedAt: po.processedAt ? po.processedAt.toISOString() : null,
        })),
        history: record.history.map((h) => ({
          id: h.id,
          oldStatus: h.oldStatus,
          newStatus: h.newStatus,
          changedByRole: h.changedByRole,
          note: h.note,
          createdAt: h.createdAt.toISOString(),
        })),
      }}
    />
  );
}

export default function TransactionDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<BrandLoader label="Loading transaction details..." />}>
      <TransactionDetailContent params={params} />
    </Suspense>
  );
}

