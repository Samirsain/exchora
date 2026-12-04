"use client";

import { useMemo, useState } from "react";
import { ArrowRight, DollarSign, Lock, RefreshCw } from "lucide-react";
import { Card } from "@astryxdesign/core/Card";
import { Stack, HStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { Button } from "@astryxdesign/core/Button";
import { IconButton } from "@astryxdesign/core/IconButton";
import { StatusDot } from "@astryxdesign/core/StatusDot";
import { Banner } from "@astryxdesign/core/Banner";
import { calculateExchangeQuote } from "@/lib/exchange/calculator";
import type { PublicRateDisplay } from "@/lib/exchange/service";
import { formatInr, formatUsd } from "@/lib/utils";
import { BrandSymbol } from "@/components/brand/BrandSymbol";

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
    <Card width="100%" padding={6} elevation="low">
      <Stack gap={5}>
        <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-[#E5EBEF] pb-4">
          <div className="flex min-w-0 items-center gap-2.5">
            <BrandSymbol size="sm" />
            <Stack gap={0.5}>
              <Text type="supporting" size="xsm" weight="semibold" color="secondary">
                LIVE CALCULATOR
              </Text>
              <Text weight="bold" hasTabularNumbers>
                {rateData
                  ? `1 USD = ₹${Number(rateData.rate).toFixed(2)}`
                  : "Rate Unavailable"}
              </Text>
            </Stack>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <span className="inline-flex items-center rounded-full border border-[#E5EBEF] bg-[#F7F9FA] px-2.5 py-1">
              <HStack gap={1.5} vAlign="center">
                <StatusDot
                  variant={rateData?.isServiceEnabled ? "success" : "warning"}
                  isPulsing={Boolean(rateData?.isServiceEnabled)}
                  label={rateData?.isServiceEnabled ? "Live Rate" : "Paused"}
                />
                <Text type="supporting" size="xsm" weight="semibold" color="primary">
                  {rateData?.isServiceEnabled ? "Live Rate" : "Paused"}
                </Text>
              </HStack>
            </span>
            <IconButton
              label="Refresh latest rate"
              tooltip="Refresh latest rate"
              size="sm"
              variant="secondary"
              isLoading={refreshing}
              onClick={handleRefreshRate}
              icon={<RefreshCw className="h-3.5 w-3.5" />}
            />
          </div>
        </div>

        {/* You Send */}
        <Stack gap={2}>
          <TextInput
            label="You Send (USD)"
            htmlName="usdAmount"
            type="text"
            inputMode="decimal"
            enterKeyHint="go"
            size="lg"
            placeholder="100.00"
            description={
              rateData
                ? `Limits: $${Number(rateData.minAmount).toLocaleString()} – $${Number(rateData.maxAmount).toLocaleString()}`
                : undefined
            }
            startIcon={<DollarSign className="h-4 w-4 text-[#123B50]" />}
            value={usdInput}
            onChange={setUsdInput}
          />

          <div className="grid grid-cols-2 gap-2 pt-1 sm:grid-cols-4">
            {PRESET_AMOUNTS.map((preset) => (
              <Button
                key={preset}
                type="button"
                size="sm"
                variant={usdInput === preset ? "primary" : "secondary"}
                onClick={() => setUsdInput(preset)}
                label={`$${Number(preset).toLocaleString()}`}
              />
            ))}
          </div>
        </Stack>

        {/* Breakdown */}
        <div className="space-y-2.5 rounded-xl border border-[#E5EBEF] bg-[#F7F9FA] p-4 text-sm">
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
        <div className="rounded-xl border border-[#18A999]/30 bg-[#18A999]/6 p-4">
          <div className="flex items-center justify-between">
            <Stack gap={0.5}>
              <Text type="label" size="xsm" color="accent">
                YOU RECEIVE (NET INR)
              </Text>
              <p className="text-3xl font-extrabold tracking-tight text-[#123B50] tabular-nums">
                {quote.valid ? formatInr(quote.netInr) : "₹0.00"}
              </p>
            </Stack>
            <span className="rounded-lg border border-[#18A999]/30 bg-white px-3 py-1.5 text-xs font-bold text-[#123B50]">
              INR
            </span>
          </div>
        </div>

        {!quote.valid && <Banner status="warning" title={quote.message} />}

        {rateData?.source === "unconfigured" && (
          <Text type="supporting" size="xsm" color="secondary">
            Preview rate shown while Supabase database credentials are pending. Live DB rates apply immediately once connected.
          </Text>
        )}

        <Button
          variant="primary"
          size="lg"
          width="100%"
          href={quote.valid ? targetHref : undefined}
          isDisabled={!quote.valid}
          endContent={<ArrowRight className="h-4 w-4" />}
          label="Exchange Now"
        />

        <HStack gap={1.5} hAlign="center" vAlign="center">
          <Lock className="h-3.5 w-3.5 text-[#18A999]" />
          <Text type="supporting" size="xsm" color="secondary">
            Your rate locks upon submission &amp; never fluctuates mid-settlement.
          </Text>
        </HStack>
      </Stack>
    </Card>
  );
}
