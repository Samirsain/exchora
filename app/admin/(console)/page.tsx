import { Suspense } from "react";
import { connection } from "next/server";
import Decimal from "decimal.js";
import { Users, FileText, Clock, CheckCircle2, XCircle, DollarSign, IndianRupee, Receipt, CalendarDays } from "lucide-react";
import { prisma, isDatabaseConfigured } from "@/lib/db/prisma";
import { Card, CardContent } from "@/components/ui/card";
import { OverviewCharts } from "@/components/admin/OverviewCharts";
import { BrandLoader } from "@/components/brand/BrandLoader";
import { formatInr, formatUsd } from "@/lib/utils";

async function AdminOverviewContent() {
  await connection();
  if (!isDatabaseConfigured()) {
    return (
      <Card>
        <CardContent className="p-8 text-sm text-[#718096]">
          Database credentials are pending. Connect Supabase DATABASE_URL and run
          Prisma push + seed to populate live admin analytics.
        </CardContent>
      </Card>
    );
  }

  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

  const [
    totalCustomers,
    totalRequests,
    pendingRequests,
    completedTransactions,
    rejectedTransactions,
    todaysTransactions,
    allRequests,
  ] = await Promise.all([
    prisma.user.count({ where: { role: "CUSTOMER" } }),
    prisma.exchangeRequest.count(),
    prisma.exchangeRequest.count({
      where: {
        status: {
          in: [
            "SUBMITTED",
            "AWAITING_USD_PAYMENT",
            "PAYMENT_SUBMITTED",
            "UNDER_VERIFICATION",
            "PAYMENT_VERIFIED",
            "PROCESSING_INR_PAYOUT",
          ],
        },
      },
    }),
    prisma.exchangeRequest.count({ where: { status: "COMPLETED" } }),
    prisma.exchangeRequest.count({ where: { status: "REJECTED" } }),
    prisma.exchangeRequest.count({ where: { createdAt: { gte: todayStart } } }),
    prisma.exchangeRequest.findMany({
      select: {
        usdAmount: true,
        netInr: true,
        serviceFee: true,
        status: true,
        createdAt: true,
      },
      orderBy: { createdAt: "asc" },
    }),
  ]);

  let totalUsd = new Decimal(0);
  let totalInr = new Decimal(0);
  let totalFees = new Decimal(0);
  const statusMap = new Map<string, number>();
  const dailyMap = new Map<string, { date: string; usdVolume: number; inrVolume: number; count: number }>();
  const monthlyMap = new Map<string, { month: string; usdVolume: number; inrVolume: number; count: number }>();

  for (const r of allRequests) {
    statusMap.set(r.status, (statusMap.get(r.status) ?? 0) + 1);
    const usd = new Decimal(r.usdAmount.toString());
    const inr = new Decimal(r.netInr.toString());
    const fee = new Decimal(r.serviceFee.toString());

    if (r.status !== "CANCELLED" && r.status !== "REJECTED" && r.status !== "DRAFT") {
      totalUsd = totalUsd.plus(usd);
      totalFees = totalFees.plus(fee);
    }
    if (r.status === "COMPLETED") {
      totalInr = totalInr.plus(inr);
    }

    const dayKey = r.createdAt.toISOString().slice(0, 10);
    const dbkt = dailyMap.get(dayKey) ?? { date: dayKey, usdVolume: 0, inrVolume: 0, count: 0 };
    dbkt.usdVolume = Number(new Decimal(dbkt.usdVolume).plus(usd).toFixed(2));
    dbkt.inrVolume = Number(new Decimal(dbkt.inrVolume).plus(inr).toFixed(2));
    dbkt.count += 1;
    dailyMap.set(dayKey, dbkt);

    const monthKey = r.createdAt.toISOString().slice(0, 7);
    const mbkt = monthlyMap.get(monthKey) ?? { month: monthKey, usdVolume: 0, inrVolume: 0, count: 0 };
    mbkt.usdVolume = Number(new Decimal(mbkt.usdVolume).plus(usd).toFixed(2));
    mbkt.inrVolume = Number(new Decimal(mbkt.inrVolume).plus(inr).toFixed(2));
    mbkt.count += 1;
    monthlyMap.set(monthKey, mbkt);
  }

  const metrics = [
    { label: "Total Customers", val: String(totalCustomers), icon: Users },
    { label: "Total Exchange Requests", val: String(totalRequests), icon: FileText },
    { label: "Pending Requests", val: String(pendingRequests), icon: Clock },
    { label: "Completed Transactions", val: String(completedTransactions), icon: CheckCircle2 },
    { label: "Rejected Transactions", val: String(rejectedTransactions), icon: XCircle },
    { label: "Total USD Volume", val: formatUsd(totalUsd.toFixed(2)), icon: DollarSign },
    { label: "Total INR Payout Volume", val: formatInr(totalInr.toFixed(2)), icon: IndianRupee },
    { label: "Total Service Fees", val: formatInr(totalFees.toFixed(2)), icon: Receipt },
    { label: "Today's Transactions", val: String(todaysTransactions), icon: CalendarDays },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-[family-name:var(--font-jakarta)] text-2xl font-bold text-[#123B50]">
          Admin Operations Overview
        </h1>
        <p className="text-sm text-[#718096]">
          Real-time volume, settlement metrics, and request distributions computed from
          PostgreSQL records.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
        {metrics.map((m, idx) => {
          const Icon = m.icon;
          return (
            <Card key={m.label} className={idx === metrics.length - 1 ? "col-span-2 lg:col-span-1" : ""}>
              <CardContent className="flex items-start justify-between gap-2 p-3.5 sm:items-center sm:p-5">
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold uppercase leading-tight tracking-wide text-[#718096] sm:text-xs">
                    {m.label}
                  </p>
                  <p className="mt-1.5 truncate text-lg font-extrabold text-[#123B50] tabular-nums sm:mt-2 sm:text-2xl">
                    {m.val}
                  </p>
                </div>
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-[#E5EBEF] bg-[#F7F9FA] sm:h-11 sm:w-11">
                  <Icon className="h-4 w-4 text-[#18A999] sm:h-5 sm:w-5" />
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <OverviewCharts
        dailyVolume={Array.from(dailyMap.values()).slice(-14)}
        monthlyVolume={Array.from(monthlyMap.values()).slice(-12)}
        statusDistribution={Array.from(statusMap.entries()).map(([status, count]) => ({
          status,
          count,
        }))}
      />
    </div>
  );
}

export default function AdminOverviewPage() {
  return (
    <Suspense fallback={<BrandLoader label="Loading overview analytics..." />}>
      <AdminOverviewContent />
    </Suspense>
  );
}

