import { z } from "zod";
import { connection } from "next/server";
import { calculateExchangeQuote } from "@/lib/exchange/calculator";
import { getActiveExchangeRate, getPlatformSettingsSafe } from "@/lib/exchange/service";
import { handleApiError, jsonOk } from "@/lib/api/http";

export async function GET() {
  try {
    await connection();
    const [rate, settings] = await Promise.all([
      getActiveExchangeRate(),
      getPlatformSettingsSafe(),
    ]);
    return jsonOk({
      rate,
      approvedPaymentProviders: settings.approvedPaymentProviders,
      exchangeServiceEnabled: settings.exchangeServiceEnabled,
    });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const usdAmount = z.union([z.number(), z.string()]).parse(body.usdAmount);
    const activeRate = await getActiveExchangeRate();

    const quote = calculateExchangeQuote(
      usdAmount,
      activeRate
        ? {
            id: activeRate.id ?? undefined,
            rate: activeRate.rate,
            feeType: activeRate.feeType,
            feeValue: activeRate.feeValue,
            minAmount: activeRate.minAmount,
            maxAmount: activeRate.maxAmount,
            isActive: activeRate.isActive,
            isServiceEnabled: activeRate.isServiceEnabled,
            effectiveFrom: activeRate.effectiveFrom,
            expiresAt: activeRate.expiresAt,
          }
        : null
    );

    return jsonOk({ quote, rateSource: activeRate?.source ?? "none" });
  } catch (err) {
    return handleApiError(err);
  }
}

