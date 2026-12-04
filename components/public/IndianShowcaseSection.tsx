"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  BadgeCheck,
  Building2,
  Clock3,
  IndianRupee,
  MapPin,
  Quote,
  Sparkles,
  Star,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  INDIAN_CORRIDOR_HIGHLIGHTS,
  INDIAN_EXCHANGE_TICKER,
  INDIAN_TESTIMONIALS,
  TESTIMONIAL_CATEGORIES,
  type IndianExchangeEvent,
  type TestimonialCategory,
} from "@/lib/constants/testimonials";

function TransferTickerPill({
  item,
  isSelected,
  onSelect,
}: {
  item: IndianExchangeEvent;
  isSelected: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      className={`group flex shrink-0 items-center gap-3.5 rounded-2xl border px-4 py-3 text-left transition-all cursor-pointer ${
        isSelected
          ? "border-[#18A999] bg-[#18A999]/18 shadow-lg shadow-black/20"
          : "border-white/12 bg-white/6 hover:border-[#18A999]/60 hover:bg-white/10"
      }`}
    >
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#18A999] to-[#128478] text-xs font-extrabold text-white shadow-sm">
        {item.initials}
      </div>
      <div className="min-w-0">
        <div className="flex items-center gap-1.5">
          <span className="truncate text-xs font-bold text-white">{item.name}</span>
          <span className="rounded-full bg-white/10 px-1.5 py-0.5 text-[10px] font-semibold text-teal-200">
            {item.city}
          </span>
        </div>
        <div className="mt-0.5 flex items-center gap-1.5 text-xs tabular-nums">
          <span className="font-semibold text-slate-300">{item.usdAmount}</span>
          <ArrowRight className="h-3 w-3 text-[#18A999]" />
          <span className="font-extrabold text-[#5CE1D1]">{item.inrNet}</span>
          <span className="text-[11px] text-slate-400">· {item.bankRail}</span>
        </div>
      </div>
    </button>
  );
}

export function IndianExchangeActivitySection() {
  const prefersReducedMotion = useReducedMotion();
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    if (isPaused || prefersReducedMotion) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % INDIAN_EXCHANGE_TICKER.length);
    }, 3600);
    return () => window.clearInterval(timer);
  }, [isPaused, prefersReducedMotion]);

  const activeTransfer = INDIAN_EXCHANGE_TICKER[activeIndex];
  const marqueeItems = useMemo(
    () => [...INDIAN_EXCHANGE_TICKER, ...INDIAN_EXCHANGE_TICKER],
    []
  );

  return (
    <section className="mx-auto max-w-7xl px-4 pt-12 sm:px-6 sm:pt-16 lg:px-8">
      <div className="relative overflow-hidden rounded-3xl border border-[#1E4B63] bg-gradient-to-br from-[#0B2638] via-[#123B50] to-[#0D374F] p-5 text-white shadow-xl sm:p-10">
        <div className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-[#18A999]/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-[#18A999]/10 blur-3xl" />

        <div className="relative z-10 grid gap-8 lg:grid-cols-12 lg:items-center">
          {/* Left column: Indian Corridor Narrative + Highlights */}
          <div className="space-y-5 lg:col-span-5">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#18A999]/40 bg-[#18A999]/15 px-3 py-1 text-xs font-bold text-[#5CE1D1]">
              <motion.span
                animate={
                  prefersReducedMotion
                    ? undefined
                    : { scale: [1, 1.35, 1], opacity: [1, 0.55, 1] }
                }
                transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
                className="h-2 w-2 rounded-full bg-[#5CE1D1]"
              />
              Verified Indian Exchange Stream
            </div>

            <h2 className="font-[family-name:var(--font-jakarta)] text-2xl font-extrabold leading-tight tracking-tight text-white sm:text-3xl">
              How Indian earners &amp; founders settle USD into INR daily
            </h2>

            <p className="text-sm leading-relaxed text-slate-300">
              From remote engineers in Bengaluru to SaaS agencies in Kochi and freelancers in
              Mumbai—see USD-to-INR bank payouts locked at transparent rates across India.
            </p>

            <div className="grid grid-cols-2 gap-2.5 pt-1 sm:grid-cols-3">
              {INDIAN_CORRIDOR_HIGHLIGHTS.map((stat, idx) => (
                <div
                  key={stat.label}
                  className={`rounded-2xl border border-white/12 bg-white/6 px-3 py-2.5 backdrop-blur-sm ${
                    idx === 2 ? "col-span-2 sm:col-span-1" : ""
                  }`}
                >
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400 sm:text-[11px]">
                    {stat.label}
                  </p>
                  <p className="mt-0.5 text-xs font-extrabold text-white sm:mt-1 sm:text-sm">
                    {stat.value}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Right column: Animated Spotlight Settlement Card */}
          <div className="lg:col-span-7">
            <div
              onMouseEnter={() => setIsPaused(true)}
              onMouseLeave={() => setIsPaused(false)}
              className="rounded-2xl border border-white/15 bg-[#092130]/75 p-5 shadow-inner backdrop-blur-md sm:p-6"
            >
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-200">
                  <Sparkles className="h-3.5 w-3.5 text-[#18A999]" />
                  Recent Settled Transfer Spotlight
                </span>
                <div className="flex items-center gap-1.5">
                  {INDIAN_EXCHANGE_TICKER.map((item, idx) => (
                    <button
                      key={item.id}
                      type="button"
                      aria-label={`View transfer by ${item.name}`}
                      onClick={() => setActiveIndex(idx)}
                      className={`h-2 rounded-full transition-all cursor-pointer ${
                        idx === activeIndex
                          ? "w-6 bg-[#18A999]"
                          : "w-2 bg-white/25 hover:bg-white/45"
                      }`}
                    />
                  ))}
                </div>
              </div>

              <AnimatePresence mode="wait">
                <motion.div
                  key={activeTransfer.id}
                  initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={prefersReducedMotion ? undefined : { opacity: 0, y: -12 }}
                  transition={{ duration: 0.28, ease: "easeOut" }}
                  className="space-y-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="flex items-center gap-3.5">
                      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-[#18A999] to-[#0F8B7E] text-sm font-extrabold text-white shadow-md">
                        {activeTransfer.initials}
                      </div>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-base font-bold text-white">
                            {activeTransfer.name}
                          </p>
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-bold text-emerald-300">
                            <BadgeCheck className="h-3.5 w-3.5" />
                            Payout Verified
                          </span>
                        </div>
                        <p className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-300">
                          <MapPin className="h-3.5 w-3.5 text-[#18A999]" />
                          {activeTransfer.city}, {activeTransfer.stateCode} · {activeTransfer.workType}
                        </p>
                      </div>
                    </div>

                    <div className="rounded-xl border border-white/10 bg-white/6 px-3 py-1.5 text-xs font-semibold text-teal-200 tabular-nums">
                      Locked @ {activeTransfer.lockedRate}/USD
                    </div>
                  </div>

                  {/* Animated USD -> INR Conversion Strip */}
                  <div className="grid items-center gap-3 rounded-2xl border border-white/12 bg-white/6 p-4 sm:grid-cols-11">
                    <div className="sm:col-span-4">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                        USD Exchanged
                      </p>
                      <p className="mt-1 text-2xl font-extrabold text-white tabular-nums">
                        {activeTransfer.usdAmount}
                      </p>
                    </div>

                    <div className="flex items-center justify-center sm:col-span-3">
                      <div className="relative flex w-full items-center justify-center gap-2 rounded-full border border-[#18A999]/40 bg-[#18A999]/15 px-3 py-1.5 text-xs font-bold text-[#5CE1D1]">
                        <motion.div
                          animate={prefersReducedMotion ? undefined : { x: [-3, 3, -3] }}
                          transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" }}
                          className="inline-flex items-center gap-1"
                        >
                          <span>USD</span>
                          <ArrowRight className="h-3.5 w-3.5" />
                          <span>INR</span>
                        </motion.div>
                      </div>
                    </div>

                    <div className="sm:col-span-4 sm:text-right">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                        INR Credited
                      </p>
                      <p className="mt-1 inline-flex items-center gap-1 text-2xl font-extrabold text-[#5CE1D1] tabular-nums">
                        <IndianRupee className="h-5 w-5" />
                        {activeTransfer.inrNet.replace("₹", "")}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-300">
                    <div className="flex flex-wrap items-center gap-4">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-white">
                        <Building2 className="h-3.5 w-3.5 text-[#18A999]" />
                        {activeTransfer.bankRail}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Clock3 className="h-3.5 w-3.5 text-[#18A999]" />
                        {activeTransfer.settledIn}
                      </span>
                    </div>
                    <span className="font-mono text-[11px] text-slate-400">
                      {activeTransfer.utrMask}
                    </span>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </div>

        {/* Continuous Horizontal Ticker */}
        <div className="relative z-10 mt-8 overflow-hidden border-t border-white/10 pt-6">
          <div className="mb-3 flex items-center justify-between text-xs text-slate-300">
            <span className="font-semibold text-teal-200">
              Click any Indian payout to inspect settlement details
            </span>
            <span className="text-[11px] text-slate-400">
              {isPaused ? "Spotlight paused" : "Auto-rotating"}
            </span>
          </div>

          {prefersReducedMotion ? (
            <div className="flex gap-3 overflow-x-auto pb-2">
              {INDIAN_EXCHANGE_TICKER.map((item, idx) => (
                <TransferTickerPill
                  key={item.id}
                  item={item}
                  isSelected={activeIndex === idx}
                  onSelect={() => setActiveIndex(idx)}
                />
              ))}
            </div>
          ) : (
            <div className="overflow-hidden">
              <motion.div
                className="flex w-max gap-3"
                animate={{ x: ["0%", "-50%"] }}
                transition={{
                  x: {
                    repeat: Infinity,
                    repeatType: "loop",
                    duration: 42,
                    ease: "linear",
                  },
                }}
              >
                {marqueeItems.map((item, rawIdx) => {
                  const originalIdx = rawIdx % INDIAN_EXCHANGE_TICKER.length;
                  return (
                    <TransferTickerPill
                      key={`${item.id}-${rawIdx}`}
                      item={item}
                      isSelected={activeIndex === originalIdx}
                      onSelect={() => setActiveIndex(originalIdx)}
                    />
                  );
                })}
              </motion.div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

export function IndianTestimonialsSection() {
  const prefersReducedMotion = useReducedMotion();
  const [selectedCategory, setSelectedCategory] = useState<TestimonialCategory>("ALL");

  const visibleTestimonials = useMemo(() => {
    if (selectedCategory === "ALL") return INDIAN_TESTIMONIALS;
    return INDIAN_TESTIMONIALS.filter((item) => item.category === selectedCategory);
  }, [selectedCategory]);

  return (
    <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-widest text-[#18A999]">
            Indian Customer Testimonials
          </p>
          <h2 className="mt-2 font-[family-name:var(--font-jakarta)] text-3xl font-bold tracking-tight text-[#123B50] sm:text-4xl">
            Trusted by Indian engineers, founders &amp; freelancers
          </h2>
          <p className="mt-3 text-base text-[#718096]">
            Real feedback from Indian customers settling international USD earnings directly
            to HDFC, ICICI, Axis, Kotak, SBI, and IDFC First bank accounts.
          </p>
        </div>

        {/* Category Filter Tabs */}
        <div className="flex flex-wrap gap-2 rounded-2xl border border-[#E5EBEF] bg-white p-1.5 shadow-sm">
          {TESTIMONIAL_CATEGORIES.map((category) => {
            const active = selectedCategory === category.key;
            return (
              <button
                key={category.key}
                type="button"
                onClick={() => setSelectedCategory(category.key)}
                className={`relative rounded-xl px-3.5 py-2 text-xs font-bold transition-colors cursor-pointer ${
                  active ? "text-white" : "text-[#718096] hover:text-[#123B50]"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="testimonial-category-pill"
                    transition={{ type: "spring", stiffness: 360, damping: 28 }}
                    className="absolute inset-0 rounded-xl bg-[#123B50]"
                  />
                )}
                <span className="relative z-10">{category.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Testimonials Grid */}
      <AnimatePresence mode="wait">
        <motion.div
          key={selectedCategory}
          initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={prefersReducedMotion ? undefined : { opacity: 0, y: -8 }}
          transition={{ duration: 0.22, ease: "easeOut" }}
          className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3"
        >
          {visibleTestimonials.map((item, idx) => (
            <motion.article
              key={item.id}
              initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.24, delay: idx * 0.04 }}
              whileHover={prefersReducedMotion ? undefined : { y: -4 }}
              className="group flex h-full flex-col justify-between rounded-2xl border border-[#E5EBEF] bg-white p-6 shadow-sm transition-colors hover:border-[#18A999]/50 hover:shadow-md"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-0.5 text-[#18A999]">
                    {Array.from({ length: item.rating }).map((_, starIdx) => (
                      <Star
                        key={`${item.id}-star-${starIdx}`}
                        className="h-4 w-4 fill-[#18A999] text-[#18A999]"
                      />
                    ))}
                  </div>
                  <Quote className="h-5 w-5 text-[#123B50]/15 transition-colors group-hover:text-[#18A999]/50" />
                </div>

                {/* Verified Exchange Pill */}
                <div className="mt-4 inline-flex items-center gap-2 rounded-xl border border-[#18A999]/25 bg-[#F2FBF9] px-3 py-1.5 text-xs font-bold text-[#0D6B61] tabular-nums">
                  <BadgeCheck className="h-3.5 w-3.5 shrink-0 text-[#18A999]" />
                  <span>{item.exchangedSummary}</span>
                </div>

                <p className="mt-4 text-sm leading-relaxed text-[#172B3A]">
                  &ldquo;{item.quote}&rdquo;
                </p>
              </div>

              <div className="mt-6 flex items-center justify-between gap-3 border-t border-[#E5EBEF] pt-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#123B50] text-xs font-extrabold text-white">
                    {item.initials}
                  </div>
                  <div>
                    <p className="text-sm font-bold text-[#123B50]">{item.name}</p>
                    <p className="text-xs text-[#718096]">
                      {item.role} · {item.city}
                    </p>
                  </div>
                </div>
                <span className="shrink-0 rounded-full border border-[#E5EBEF] bg-[#F7F9FA] px-2.5 py-1 text-[11px] font-semibold text-[#123B50]">
                  {item.bankRail}
                </span>
              </div>
            </motion.article>
          ))}
        </motion.div>
      </AnimatePresence>

        <div className="mt-6 flex flex-col gap-3 rounded-2xl border border-[#E5EBEF] bg-white p-5 sm:mt-10 sm:flex-row sm:items-center sm:justify-between sm:px-6 sm:py-4">
        <p className="text-sm text-[#718096]">
          Ready to lock today&apos;s live USD → INR rate for your Indian bank account?
        </p>
        <Button asChild variant="accent" size="default" className="min-h-11 w-full sm:w-auto">
          <Link href="/dashboard/exchange">
            Exchange USD to INR
            <ArrowRight className="h-4 w-4" />
          </Link>
        </Button>
      </div>
    </section>
  );
}
