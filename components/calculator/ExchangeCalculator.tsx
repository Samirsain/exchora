"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, Lock, AlertCircle, RefreshCw } from "lucide-react";
import { calculateExchangeQuote } from "@/lib/exchange/calculator";
import type { PublicRateDisplay } from "@/lib/exchange/service";
import { formatInr, formatUsd } from "@/lib/utils";
import { BrandSymbol } from "@/components/brand/BrandSymbol";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

const PRESET_AMOUNTS = ["100", "500", "1000", "5000"];

export function ExchangeCalculator({
  initialRate,
  ctaHrefBase = "/dashboard/exchange",
}: {
  initialRate: PublicRateDisplay | null;
  ctaHrefBase?: string;
}) {
  const [rateData, setRateData] = useState<PublicRateDisplay | null>(initialRate);
  const [usdInput, setUsdInput] = useState<string>("100");
  const [refreshing, setRefreshing] = useState(false);

  const quote = useMemo(() => {
    if (!rateData) {
      return calculateExchangeQuote(usdInput, null);
    }
    return calculateExchangeQuote(usdInput, {
      id: rateData.id ?? undefined,
      rate: rateData.rate,
      feeType: rateData.feeType,
      feeValue: rateData.feeValue,
      minAmount: rateData.minAmount,
      maxAmount: rateData.maxAmount,
      isActive: rateData.isActive,
      isServiceEnabled: rateData.isServiceEnabled,
      effectiveFrom: rateData.effectiveFrom,
      expiresAt: rateData.expiresAt,
    });
  }, [usdInput, rateData]);

  async function handleRefreshRate() {
    setRefreshing(true);
    try {
      const res = await fetch("/api/exchange/rate", { cache: "no-store" });
      if (res.ok) {
        const json = await res.json();
        if (json.ok && json.data?.rate) {
          setRateData(json.data.rate);
        }
      }
    } finally {
      setRefreshing(false);
    }
  }

  const targetHref =
    quote.valid ? `${ctaHrefBase}?usd=${encodeURIComponent(quote.usdAmount)}` : ctaHrefBase;

  return (
    <motion.div
      initial={false}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-2xl border border-[#E5EBEF] bg-white p-5 shadow-[0_12px_36px_rgba(18,59,80,0.08)] sm:p-7"
    >
      <div className="mb-5 flex items-center justify-between border-b border-[#E5EBEF] pb-4">
        <div className="flex items-center gap-2.5">
          <BrandSymbol size="sm" />
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#718096]">
              Live Exchange Calculator
            </p>
            <p className="text-sm font-bold text-[#123B50]">
              {rateData
                ? `1 USD = ₹${Number(rateData.rate).toFixed(2)} INR`
                : "Rate Unavailable"}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Badge variant={rateData?.isServiceEnabled ? "teal" : "amber"} className="whitespace-nowrap">
            <span className="h-1.5 w-1.5 rounded-full bg-current" />
            {rateData?.isServiceEnabled ? "Live Rate" : "Paused"}
          </Badge>
          <button
            type="button"
            onClick={handleRefreshRate}
            disabled={refreshing}
            title="Refresh latest rate"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E5EBEF] text-[#718096] transition-colors hover:bg-[#F7F9FA] hover:text-[#123B50]"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} />
          </button>
        </div>
      </div>

      {/* You Send */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-1 text-xs font-semibold uppercase tracking-wide text-[#718096]">
          <label htmlFor="calc-usd-input">You Send (USD)</label>
          {rateData && (
            <span>
              Limits: ${Number(rateData.minAmount).toLocaleString()} – $
              {Number(rateData.maxAmount).toLocaleString()}
            </span>
          )}
        </div>
        <div className="relative flex items-center">
          <span className="pointer-events-none absolute left-4 text-lg font-bold text-[#123B50]">
            $
          </span>
          <Input
            id="calc-usd-input"
            type="number"
            inputMode="decimal"
            step="0.01"
            min="0"
            value={usdInput}
            onChange={(e) => setUsdInput(e.target.value)}
            className="h-14 rounded-xl border-[#E5EBEF] bg-[#F7F9FA] pl-9 pr-20 text-2xl font-bold text-[#123B50] tabular-nums focus-visible:bg-white"
            placeholder="100.00"
          />
          <span className="absolute right-3 rounded-lg border border-[#E5EBEF] bg-white px-2.5 py-1 text-xs font-bold text-[#123B50]">
            USD
          </span>
        </div>

        <div className="grid grid-cols-4 gap-2 pt-1 sm:flex sm:flex-wrap">
          {PRESET_AMOUNTS.map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => setUsdInput(preset)}
              className={`min-h-10 rounded-lg border px-2 py-1.5 text-xs font-semibold transition-colors cursor-pointer sm:min-h-0 sm:px-2.5 sm:py-1 ${
                usdInput === preset
                  ? "border-[#18A999] bg-[#18A999]/10 text-[#0F766E]"
                  : "border-[#E5EBEF] bg-white text-[#718096] hover:border-[#123B50]/30 hover:text-[#123B50]"
              }`}
            >
              ${Number(preset).toLocaleString()}
            </button>
          ))}
        </div>
      </div>

      {/* Breakdown */}
      <div className="my-5 space-y-2.5 rounded-xl border border-[#E5EBEF] bg-[#F7F9FA] p-4 text-sm">
        <div className="flex items-center justify-between text-[#718096]">
          <span>Exchange Rate</span>
          <span className="font-semibold text-[#172B3A] tabular-nums">
            {rateData ? `1 USD = ₹${Number(rateData.rate).toFixed(4)}` : "—"}
          </span>
        </div>
        <div className="flex items-center justify-between text-[#718096]">
          <span>Gross INR</span>
          <span className="font-semibold text-[#172B3A] tabular-nums">
            {quote.valid ? formatInr(quote.grossInr) : "—"}
          </span>
        </div>
        <div className="flex items-center justify-between text-[#718096]">
          <span>
            Service Fee{" "}
            {rateData
              ? rateData.feeType === "PERCENTAGE"
                ? `(${Number(rateData.feeValue).toFixed(2)}%)`
                : "(Fixed)"
              : ""}
          </span>
          <span className="font-semibold text-[#172B3A] tabular-nums">
            {quote.valid ? `- ${formatInr(quote.serviceFee)}` : "—"}
          </span>
        </div>
        <div className="flex items-center justify-between border-t border-[#E5EBEF] pt-2.5 text-xs text-[#718096]">
          <span>Min / Max Exchange</span>
          <span className="tabular-nums">
            {rateData
              ? `${formatUsd(rateData.minAmount)} / ${formatUsd(rateData.maxAmount)}`
              : "—"}
          </span>
        </div>
      </div>

      {/* You Receive */}
      <div className="mb-5 rounded-xl border border-[#18A999]/30 bg-[#18A999]/6 p-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-[#0F766E]">
              You Receive (Net INR)
            </p>
            <p className="mt-1 text-3xl font-extrabold tracking-tight text-[#123B50] tabular-nums">
              {quote.valid ? formatInr(quote.netInr) : "₹0.00"}
            </p>
          </div>
          <span className="rounded-lg border border-[#18A999]/30 bg-white px-3 py-1.5 text-xs font-bold text-[#123B50]">
            INR
          </span>
        </div>
      </div>

      {!quote.valid && (
        <div className="mb-4 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{quote.message}</span>
        </div>
      )}

      {rateData?.source === "unconfigured" && (
        <p className="mb-4 text-[11px] text-[#718096]">
          Preview rate shown while Supabase database credentials are pending. Live DB rates apply immediately once connected.
        </p>
      )}

      {quote.valid ? (
        <Button asChild variant="accent" size="lg" className="min-h-12 w-full justify-between text-base">
          <Link href={targetHref}>
            <span>Exchange Now</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </Button>
      ) : (
        <Button
          type="button"
          variant="accent"
          size="lg"
          disabled
          className="w-full justify-between text-base"
        >
          <span>Exchange Now</span>
          <ArrowRight className="h-4 w-4" />
        </Button>
      )}

      <div className="mt-3 flex items-center justify-center gap-1.5 text-xs text-[#718096]">
        <Lock className="h-3.5 w-3.5 text-[#18A999]" />
        <span>Your rate locks upon submission &amp; never fluctuates mid-settlement.</span>
      </div>
    </motion.div>
  );
}
