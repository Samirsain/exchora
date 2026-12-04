import { Suspense } from "react";
import { ArrowRight, CheckCircle2, Lock, ShieldCheck, TrendingUp } from "lucide-react";
import { Button } from "@astryxdesign/core/Button";
import { StatusDot } from "@astryxdesign/core/StatusDot";
import { getCachedActiveRate } from "@/lib/db/cached";
import { ExchangeCalculator } from "@/components/calculator/ExchangeCalculator";
import {
  FaqSection,
  HowItWorksSection,
  SupportCtaSection,
  WhyChooseSection,
} from "@/components/public/HomeSections";
import {
  IndianExchangeActivitySection,
  IndianTestimonialsSection,
} from "@/components/public/IndianShowcaseSection";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { formatDateTime, formatUsd } from "@/lib/utils";

async function HeroCalculatorSlot() {
  const rate = await getCachedActiveRate();
  return <ExchangeCalculator initialRate={rate} ctaHrefBase="/dashboard/exchange" />;
}

async function CurrentRateBanner() {
  const rate = await getCachedActiveRate();
  return (
    <section id="rates" className="mx-auto max-w-7xl px-4 pt-12 sm:px-6 sm:pt-20 lg:px-8">
      <Card className="overflow-hidden border-[#E5EBEF] bg-white">
        <CardContent className="grid gap-6 p-5 sm:p-8 md:grid-cols-3 md:items-center md:gap-8 md:p-10">
          <div className="space-y-2">
            <span className="inline-flex items-center gap-2 rounded-full border border-[#E5EBEF] bg-[#F7F9FA] px-3 py-1 text-xs font-semibold text-[#123B50]">
              <StatusDot
                variant={rate?.isServiceEnabled ? "success" : "warning"}
                isPulsing={Boolean(rate?.isServiceEnabled)}
                label={rate?.isServiceEnabled ? "Admin-Controlled Live Rate" : "Service Paused"}
              />
              {rate?.isServiceEnabled ? "Admin-Controlled Live Rate" : "Service Paused"}
            </span>
            <h2 className="font-[family-name:var(--font-jakarta)] text-2xl font-bold text-[#123B50]">
              Current USD / INR Benchmark
            </h2>
            <p className="text-sm text-[#718096]">
              Published directly by Exchora treasury controls. New requests lock this rate upon submission.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4 rounded-2xl border border-[#E5EBEF] bg-[#F7F9FA] p-5 md:col-span-2 sm:grid-cols-4">
            <div>
              <p className="text-xs font-semibold uppercase text-[#718096]">Exchange Rate</p>
              <p className="mt-1 text-xl font-extrabold text-[#123B50] tabular-nums">
                {rate ? `₹${Number(rate.rate).toFixed(2)}` : "—"}
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase text-[#718096]">Service Fee</p>
              <p className="mt-1 text-xl font-extrabold text-[#123B50] tabular-nums">
                {rate
                  ? rate.feeType === "PERCENTAGE"
                    ? `${Number(rate.feeValue).toFixed(2)}%`
                    : `₹${Number(rate.feeValue).toFixed(0)}`
                  : "—"}
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase text-[#718096]">Min Amount</p>
              <p className="mt-1 text-xl font-extrabold text-[#123B50] tabular-nums">
                {rate ? formatUsd(rate.minAmount) : "—"}
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase text-[#718096]">Max Amount</p>
              <p className="mt-1 text-xl font-extrabold text-[#123B50] tabular-nums">
                {rate ? formatUsd(rate.maxAmount) : "—"}
              </p>
            </div>
            {rate && (
              <p className="col-span-2 text-xs text-[#718096] sm:col-span-4">
                Effective since: {formatDateTime(rate.effectiveFrom)}
              </p>
            )}
          </div>
        </CardContent>
      </Card>
    </section>
  );
}

export default function HomePage() {
  return (
    <div>
      {/* Hero */}
      <section className="border-b border-[#E5EBEF] bg-white">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-8 sm:px-6 sm:py-16 lg:grid-cols-12 lg:items-center lg:gap-10 lg:px-8 lg:py-24">
          <div className="space-y-5 sm:space-y-7 lg:col-span-6">
            <Badge variant="navy" className="px-3 py-1">
              <TrendingUp className="h-3.5 w-3.5 text-[#18A999]" />
              USD → INR Regulated Corridor
            </Badge>

            <h1 className="font-[family-name:var(--font-jakarta)] text-[1.95rem] font-extrabold leading-[1.15] tracking-tight text-[#123B50] sm:text-5xl sm:leading-[1.12]">
              Exchange USD to INR. Simple, Secure &amp; Transparent.
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-[#718096] sm:text-lg">
              Calculate your exchange instantly and submit your exchange request with a
              transparent conversion rate.
            </p>

            <div className="grid grid-cols-1 gap-3 sm:flex sm:flex-wrap sm:items-center sm:gap-3.5">
              <Button
                href="/dashboard/exchange"
                variant="primary"
                size="lg"
                endContent={<ArrowRight className="h-4 w-4" />}
                label="Exchange Now"
              />
              <Button
                href="/how-it-works"
                variant="secondary"
                size="lg"
                label="How It Works"
              />
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2 sm:grid-cols-3 sm:pt-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#172B3A]">
                <Lock className="h-4 w-4 text-[#18A999]" />
                Quote-Locked Rates
              </div>
              <div className="flex items-center gap-2 text-xs font-semibold text-[#172B3A]">
                <ShieldCheck className="h-4 w-4 text-[#18A999]" />
                Partner-Verified Settlement
              </div>
              <div className="flex items-center gap-2 text-xs font-semibold text-[#172B3A]">
                <CheckCircle2 className="h-4 w-4 text-[#18A999]" />
                Full Audit History
              </div>
            </div>
          </div>

          <div className="lg:col-span-6">
            <Suspense
              fallback={
                <div className="h-[540px] animate-pulse rounded-2xl border border-[#E5EBEF] bg-[#F7F9FA]" />
              }
            >
              <HeroCalculatorSlot />
            </Suspense>
          </div>
        </div>
      </section>

      <Suspense fallback={null}>
        <CurrentRateBanner />
      </Suspense>

      <IndianExchangeActivitySection />
      <HowItWorksSection />
      <WhyChooseSection />
      <IndianTestimonialsSection />
      <FaqSection />
      <SupportCtaSection />
    </div>
  );
}

