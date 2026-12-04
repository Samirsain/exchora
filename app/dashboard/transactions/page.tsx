import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { prisma, isDatabaseConfigured } from "@/lib/db/prisma";
import { getCurrentSession } from "@/lib/auth/session";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { RequestStatusBadge } from "@/components/ui/status-badge";
import { BrandLoader } from "@/components/brand/BrandLoader";
import { formatDateTime, formatInr, formatUsd } from "@/lib/utils";

async function MyRequestsTable() {
  await connection();
  if (!isDatabaseConfigured()) {
    return (
      <Card>
        <CardContent className="p-8 text-sm text-[#718096]">
          Connect PostgreSQL / Supabase in .env to view your exchange requests.
        </CardContent>
      </Card>
    );
  }

  const user = await getCurrentSession();
  if (!user) redirect("/login");

  const requests = await prisma.exchangeRequest.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
  });

  return (
    <Card>
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <CardTitle>My Exchange Requests</CardTitle>
          <CardDescription>
            Complete history of your USD-to-INR submissions with locked rates and fee breakdown.
          </CardDescription>
        </div>
        <Button asChild variant="accent" size="sm">
          <Link href="/dashboard/exchange">New Exchange Request</Link>
        </Button>
      </CardHeader>
      <CardContent>
        {requests.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#E5EBEF] p-10 text-center text-sm text-[#718096]">
            No exchange requests submitted yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[#E5EBEF] text-xs uppercase text-[#718096]">
                  <th className="py-3 pr-4 font-semibold">Request ID</th>
                  <th className="py-3 pr-4 font-semibold">USD Amount</th>
                  <th className="py-3 pr-4 font-semibold">Exchange Rate</th>
                  <th className="py-3 pr-4 font-semibold">INR Amount</th>
                  <th className="py-3 pr-4 font-semibold">Service Fee</th>
                  <th className="py-3 pr-4 font-semibold">Status</th>
                  <th className="py-3 pr-4 font-semibold">Created At</th>
                  <th className="py-3 text-right font-semibold">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5EBEF]">
                {requests.map((req) => (
                  <tr key={req.id} className="hover:bg-[#F7F9FA]/80">
                    <td className="py-3.5 pr-4 font-mono text-xs font-bold text-[#123B50]">
                      {req.referenceCode}
                    </td>
                    <td className="py-3.5 pr-4 font-semibold tabular-nums">
                      {formatUsd(req.usdAmount.toString())}
                    </td>
                    <td className="py-3.5 pr-4 tabular-nums text-[#718096]">
                      ₹{Number(req.exchangeRate).toFixed(4)}
                    </td>
                    <td className="py-3.5 pr-4 font-bold text-[#123B50] tabular-nums">
                      {formatInr(req.netInr.toString())}
                    </td>
                    <td className="py-3.5 pr-4 tabular-nums text-[#718096]">
                      {formatInr(req.serviceFee.toString())}
                    </td>
                    <td className="py-3.5 pr-4">
                      <RequestStatusBadge status={req.status} />
                    </td>
                    <td className="py-3.5 pr-4 text-xs text-[#718096]">
                      {formatDateTime(req.createdAt)}
                    </td>
                    <td className="py-3.5 text-right">
                      <Link
                        href={`/dashboard/transactions/${req.id}`}
                        className="text-xs font-semibold text-[#18A999] hover:underline"
                      >
                        View details →
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default function TransactionsListPage() {
  return (
    <Suspense fallback={<BrandLoader label="Loading your transactions..." />}>
      <MyRequestsTable />
    </Suspense>
  );
}

