import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { ArrowRight, Clock, CheckCircle2, XCircle, Layers, TrendingUp } from "lucide-react";
import { prisma, isDatabaseConfigured } from "@/lib/db/prisma";
import { getCurrentSession } from "@/lib/auth/session";
import { getActiveExchangeRate } from "@/lib/exchange/service";
import { Button } from "@astryxdesign/core/Button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { RequestStatusBadge } from "@/components/ui/status-badge";
import { BrandLoader } from "@/components/brand/BrandLoader";
import { formatDateTime, formatInr, formatUsd } from "@/lib/utils";

async function CustomerOverviewContent() {
  await connection();
  if (!isDatabaseConfigured()) {
    return (
      <Card>
        <CardContent className="p-8 text-sm text-[#718096]">
          Database credentials are pending configuration. Once connected, your live
          exchange statistics and requests will appear here.
        </CardContent>
      </Card>
    );
  }

  const user = await getCurrentSession();
  if (!user) redirect("/login");

  const [requests, activeRate] = await Promise.all([
    prisma.exchangeRequest.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
    }),
    getActiveExchangeRate(),
  ]);

  const totalCount = requests.length;
  const pendingCount = requests.filter((r) =>
    [
      "DRAFT",
      "SUBMITTED",
      "AWAITING_USD_PAYMENT",
      "PAYMENT_SUBMITTED",
      "UNDER_VERIFICATION",
      "PAYMENT_VERIFIED",
      "PROCESSING_INR_PAYOUT",
      "REFUND_PENDING",
    ].includes(r.status)
  ).length;
  const completedCount = requests.filter((r) => r.status === "COMPLETED").length;
  const cancelledCount = requests.filter((r) => r.status === "CANCELLED").length;
  const recent = requests.slice(0, 6);

  const stats = [
    { label: "Total Requests", value: totalCount, icon: Layers, tone: "text-[#123B50]" },
    { label: "Pending Requests", value: pendingCount, icon: Clock, tone: "text-amber-600" },
    { label: "Completed Requests", value: completedCount, icon: CheckCircle2, tone: "text-emerald-600" },
    { label: "Cancelled Requests", value: cancelledCount, icon: XCircle, tone: "text-[#718096]" },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-[family-name:var(--font-jakarta)] text-2xl font-bold text-[#123B50]">
            Welcome back, {user.name}
          </h1>
          <p className="text-sm text-[#718096]">
            Monitor your locked USD-to-INR quotes, payment verifications, and INR payouts.
          </p>
        </div>
        <Button
          href="/dashboard/exchange"
          variant="primary"
          size="md"
          endContent={<ArrowRight className="h-4 w-4" />}
          label="Submit Exchange Request"
        />
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {stats.map((s) => {
          const Icon = s.icon;
          return (
            <Card key={s.label}>
              <CardContent className="flex items-start justify-between gap-2 p-3.5 sm:items-center sm:p-5">
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold uppercase leading-tight tracking-wide text-[#718096] sm:text-xs">
                    {s.label}
                  </p>
                  <p className="mt-1.5 text-2xl font-extrabold text-[#123B50] tabular-nums sm:mt-2 sm:text-3xl">
                    {s.value}
                  </p>
                </div>
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-[#E5EBEF] bg-[#F7F9FA] sm:h-11 sm:w-11">
                  <Icon className={`h-4 w-4 sm:h-5 sm:w-5 ${s.tone}`} />
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Current Rate Banner */}
      <Card className="border-[#18A999]/30 bg-white">
        <CardContent className="flex flex-col justify-between gap-4 p-6 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3.5">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#123B50] text-white">
              <TrendingUp className="h-6 w-6 text-[#18A999]" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-[#718096]">
                Current Live Exchange Rate
              </p>
              <p className="text-xl font-extrabold text-[#123B50] tabular-nums">
                {activeRate
                  ? `1 USD = ₹${Number(activeRate.rate).toFixed(4)} INR`
                  : "Rate temporarily unavailable"}
              </p>
              {activeRate && (
                <p className="text-xs text-[#718096]">
                  Fee:{" "}
                  {activeRate.feeType === "PERCENTAGE"
                    ? `${Number(activeRate.feeValue).toFixed(2)}%`
                    : formatInr(activeRate.feeValue)}{" "}
                  • Limits: {formatUsd(activeRate.minAmount)} – {formatUsd(activeRate.maxAmount)}
                </p>
              )}
            </div>
          </div>
          <Button
            href="/dashboard/exchange"
            variant="secondary"
            size="md"
            label="Calculate & Lock Quote"
          />
        </CardContent>
      </Card>

      {/* Recent Transactions */}
      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle>Recent Transactions</CardTitle>
            <CardDescription>
              Each request permanently preserves the rate locked at submission.
            </CardDescription>
          </div>
          <div className="shrink-0 self-start sm:self-center">
            <Button href="/dashboard/transactions" variant="ghost" size="sm" label="View all" />
          </div>
        </CardHeader>
        <CardContent>
          {recent.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#E5EBEF] p-8 text-center">
              <p className="text-sm text-[#718096]">
                You haven&apos;t submitted any exchange requests yet.
              </p>
              <div className="mt-4 flex justify-center">
                <Button
                  href="/dashboard/exchange"
                  variant="primary"
                  size="sm"
                  label="Create your first request"
                />
              </div>
            </div>
          ) : (
            <>
              <div className="space-y-3 md:hidden">
                {recent.map((r) => (
                  <Link
                    key={r.id}
                    href={`/dashboard/transactions/${r.id}`}
                    className="block rounded-xl border border-[#E5EBEF] bg-[#F7F9FA] p-4 transition-colors hover:border-[#18A999]/50"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-bold text-[#123B50]">
                        {r.referenceCode}
                      </span>
                      <RequestStatusBadge status={r.status} />
                    </div>
                    <div className="mt-3 flex items-baseline justify-between gap-2 tabular-nums">
                      <span className="text-sm font-semibold text-[#172B3A]">
                        {formatUsd(r.usdAmount.toString())}
                      </span>
                      <span className="text-base font-extrabold text-[#123B50]">
                        {formatInr(r.netInr.toString())}
                      </span>
                    </div>
                    <div className="mt-2 flex items-center justify-between text-xs text-[#718096]">
                      <span>Locked ₹{Number(r.exchangeRate).toFixed(2)}</span>
                      <span className="font-semibold text-[#18A999]">View details →</span>
                    </div>
                  </Link>
                ))}
              </div>

              <div className="hidden overflow-x-auto md:block">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#E5EBEF] text-xs uppercase text-[#718096]">
                      <th className="py-3 pr-4 font-semibold">Request ID</th>
                      <th className="py-3 pr-4 font-semibold">USD</th>
                      <th className="py-3 pr-4 font-semibold">Locked Rate</th>
                      <th className="py-3 pr-4 font-semibold">Net INR</th>
                      <th className="py-3 pr-4 font-semibold">Status</th>
                      <th className="py-3 pr-4 font-semibold">Created</th>
                      <th className="py-3 text-right font-semibold">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5EBEF]">
                    {recent.map((r) => (
                      <tr key={r.id} className="hover:bg-[#F7F9FA]/70">
                        <td className="py-3.5 pr-4 font-mono text-xs font-bold text-[#123B50]">
                          {r.referenceCode}
                        </td>
                        <td className="py-3.5 pr-4 font-semibold tabular-nums">
                          {formatUsd(r.usdAmount.toString())}
                        </td>
                        <td className="py-3.5 pr-4 tabular-nums text-[#718096]">
                          ₹{Number(r.exchangeRate).toFixed(4)}
                        </td>
                        <td className="py-3.5 pr-4 font-bold text-[#123B50] tabular-nums">
                          {formatInr(r.netInr.toString())}
                        </td>
                        <td className="py-3.5 pr-4">
                          <RequestStatusBadge status={r.status} />
                        </td>
                        <td className="py-3.5 pr-4 text-xs text-[#718096]">
                          {formatDateTime(r.createdAt)}
                        </td>
                        <td className="py-3.5 text-right">
                          <Link
                            href={`/dashboard/transactions/${r.id}`}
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
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default function CustomerOverviewPage() {
  return (
    <Suspense fallback={<BrandLoader label="Loading account overview..." />}>
      <CustomerOverviewContent />
    </Suspense>
  );
}

