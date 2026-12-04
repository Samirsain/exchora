import { prisma } from "@/lib/db/prisma";
import { requireAdmin } from "@/lib/auth/session";
import { handleApiError, jsonOk, requireDatabaseOrThrow } from "@/lib/api/http";
import Decimal from "decimal.js";

export async function GET() {
  try {
    requireDatabaseOrThrow();
    await requireAdmin();

    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const [
      totalCustomers,
      totalRequests,
      pendingRequests,
      completedRequests,
      rejectedRequests,
      todaysRequests,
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
    let totalInrPayout = new Decimal(0);
    let totalFees = new Decimal(0);

    const statusCounts = new Map<string, number>();
    const dailyMap = new Map<string, { date: string; usdVolume: number; inrVolume: number; count: number }>();
    const monthlyMap = new Map<string, { month: string; usdVolume: number; inrVolume: number; count: number }>();

    for (const r of allRequests) {
      statusCounts.set(r.status, (statusCounts.get(r.status) ?? 0) + 1);

      const usd = new Decimal(r.usdAmount.toString());
      const inr = new Decimal(r.netInr.toString());
      const fee = new Decimal(r.serviceFee.toString());

      if (r.status !== "CANCELLED" && r.status !== "REJECTED" && r.status !== "DRAFT") {
        totalUsd = totalUsd.plus(usd);
        totalFees = totalFees.plus(fee);
      }
      if (r.status === "COMPLETED") {
        totalInrPayout = totalInrPayout.plus(inr);
      }

      const dayKey = r.createdAt.toISOString().slice(0, 10);
      const dayBucket = dailyMap.get(dayKey) ?? {
        date: dayKey,
        usdVolume: 0,
        inrVolume: 0,
        count: 0,
      };
      dayBucket.usdVolume = Number(new Decimal(dayBucket.usdVolume).plus(usd).toFixed(2));
      dayBucket.inrVolume = Number(new Decimal(dayBucket.inrVolume).plus(inr).toFixed(2));
      dayBucket.count += 1;
      dailyMap.set(dayKey, dayBucket);

      const monthKey = r.createdAt.toISOString().slice(0, 7);
      const monthBucket = monthlyMap.get(monthKey) ?? {
        month: monthKey,
        usdVolume: 0,
        inrVolume: 0,
        count: 0,
      };
      monthBucket.usdVolume = Number(new Decimal(monthBucket.usdVolume).plus(usd).toFixed(2));
      monthBucket.inrVolume = Number(new Decimal(monthBucket.inrVolume).plus(inr).toFixed(2));
      monthBucket.count += 1;
      monthlyMap.set(monthKey, monthBucket);
    }

    return jsonOk({
      stats: {
        totalCustomers,
        totalRequests,
        pendingRequests,
        completedTransactions: completedRequests,
        rejectedTransactions: rejectedRequests,
        todaysTransactions: todaysRequests,
        totalUsdVolume: totalUsd.toFixed(2),
        totalInrPayoutVolume: totalInrPayout.toFixed(2),
        totalServiceFees: totalFees.toFixed(2),
      },
      charts: {
        dailyVolume: Array.from(dailyMap.values()).slice(-14),
        monthlyVolume: Array.from(monthlyMap.values()).slice(-12),
        statusDistribution: Array.from(statusCounts.entries()).map(([status, count]) => ({
          status,
          count,
        })),
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}

