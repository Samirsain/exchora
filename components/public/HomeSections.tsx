"use client";

import { useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  Calculator,
  Upload,
  ShieldCheck,
  Landmark,
  CheckCircle2,
  ChevronDown,
  Lock,
  FileText,
  HeadphonesIcon,
  ArrowRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

const STEPS = [
  {
    step: "01",
    title: "Calculate & Lock Rate",
    desc: "Enter your USD amount to see the live conversion rate, service fee, and exact net INR receivable before submitting.",
    icon: Calculator,
  },
  {
    step: "02",
    title: "Submit USD Payment Proof",
    desc: "Follow your authorized partner settlement instructions and upload your payment reference and confirmation document.",
    icon: Upload,
  },
  {
    step: "03",
    title: "Independent Verification",
    desc: "Exchora compliance verifies your USD receipt against partner settlement records—never relying solely on screenshots.",
    icon: ShieldCheck,
  },
  {
    step: "04",
    title: "Verified INR Payout",
    desc: "Once settled, the authorized INR payout is processed to your verified beneficiary bank account with an auditable receipt.",
    icon: Landmark,
  },
];

const REASONS = [
  {
    title: "Transparent Rate & Clear Fees",
    desc: "See the exact exchange rate, gross INR, and fixed or percentage service fee upfront—with zero hidden spread markups.",
    icon: CheckCircle2,
  },
  {
    title: "Immutable Rate Locking",
    desc: "Every submitted request stores its own locked rate. Subsequent admin rate adjustments never alter historical transactions.",
    icon: Lock,
  },
  {
    title: "Complete Audit Trail",
    desc: "Track all 12 lifecycle stages from submission through verification and payout with timestamped transaction history and receipts.",
    icon: FileText,
  },
  {
    title: "Regulated Workflow & Support",
    desc: "Designed for authorized financial partner settlement under FEMA, RBI, KYC, and AML guardrails with dedicated support.",
    icon: HeadphonesIcon,
  },
];

const FAQS = [
  {
    q: "How is my USD to INR exchange rate determined?",
    a: "Exchora's live exchange rate is published directly by treasury administration in our database. Your quote updates instantly in the calculator and is locked to your specific transaction the moment you submit a request.",
  },
  {
    q: "Does changing the exchange rate later affect my pending request?",
    a: "No. Every submitted exchange request permanently stores its own locked exchange rate, fee configuration, gross INR, and net INR payout. Future rate changes only apply to new requests.",
  },
  {
    q: "How are payments verified before INR payout?",
    a: "Uploaded proofs are reviewed alongside independent settlement records from our authorized payment partners. We never treat an uploaded screenshot alone as proof of settlement.",
  },
  {
    q: "Can I cancel a request if I haven't sent the USD payment yet?",
    a: "Yes. Requests in Draft, Submitted, or Awaiting USD Payment status can be cancelled directly from your Customer Dashboard transaction page.",
  },
  {
    q: "What compliance standards apply before real-money settlement?",
    a: "Real-money cross-border remittance and INR payouts operate strictly through authorized dealer banks or regulated financial partners in accordance with FEMA, RBI, Payment Aggregator, and KYC/AML requirements.",
  },
];

export function HowItWorksSection() {
  return (
    <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
      <div className="mb-12 max-w-2xl">
        <p className="text-xs font-bold uppercase tracking-widest text-[#18A999]">
          How It Works
        </p>
        <h2 className="mt-2 font-[family-name:var(--font-jakarta)] text-3xl font-bold tracking-tight text-[#123B50] sm:text-4xl">
          Four structured steps from USD quote to INR receipt
        </h2>
        <p className="mt-3 text-base text-[#718096]">
          Every stage is tracked, verified, and auditable inside your dashboard.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        {STEPS.map((item, idx) => {
          const Icon = item.icon;
          return (
            <motion.div
              key={item.step}
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.3, delay: idx * 0.06 }}
            >
              <Card className="h-full transition-colors hover:border-[#18A999]/40">
                <CardContent className="flex h-full flex-col justify-between p-6">
                  <div>
                    <div className="mb-5 flex items-center justify-between">
                      <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#E5EBEF] bg-[#F7F9FA] text-[#123B50]">
                        <Icon className="h-5 w-5 text-[#18A999]" />
                      </div>
                      <span className="text-xs font-bold tracking-widest text-[#718096]">
                        STEP {item.step}
                      </span>
                    </div>
                    <h3 className="text-base font-bold text-[#123B50]">{item.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#718096]">
                      {item.desc}
                    </p>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </div>
    </section>
  );
}

export function WhyChooseSection() {
  return (
    <section className="border-y border-[#E5EBEF] bg-white">
      <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="mb-12 max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-widest text-[#18A999]">
            Why Choose Exchora
          </p>
          <h2 className="mt-2 font-[family-name:var(--font-jakarta)] text-3xl font-bold tracking-tight text-[#123B50] sm:text-4xl">
            Institutional precision with zero guesswork
          </h2>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          {REASONS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="flex gap-4 rounded-2xl border border-[#E5EBEF] bg-[#F7F9FA] p-6"
              >
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#123B50] text-white">
                  <Icon className="h-5 w-5 text-[#18A999]" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-[#123B50]">{item.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#718096]">
                    {item.desc}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export function FaqSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section className="mx-auto max-w-4xl px-4 py-20 sm:px-6 lg:px-8">
      <div className="mb-10 text-center">
        <p className="text-xs font-bold uppercase tracking-widest text-[#18A999]">
          Frequently Asked Questions
        </p>
        <h2 className="mt-2 font-[family-name:var(--font-jakarta)] text-3xl font-bold tracking-tight text-[#123B50]">
          Clear answers on rates, verification, and compliance
        </h2>
      </div>

      <div className="space-y-3">
        {FAQS.map((faq, idx) => {
          const isOpen = openIndex === idx;
          return (
            <div
              key={faq.q}
              className="overflow-hidden rounded-2xl border border-[#E5EBEF] bg-white"
            >
              <button
                type="button"
                onClick={() => setOpenIndex(isOpen ? null : idx)}
                className="flex w-full items-center justify-between gap-4 px-6 py-4 text-left font-semibold text-[#123B50] transition-colors hover:bg-[#F7F9FA] cursor-pointer"
              >
                <span className="text-sm sm:text-base">{faq.q}</span>
                <ChevronDown
                  className={`h-4 w-4 shrink-0 text-[#718096] transition-transform duration-200 ${
                    isOpen ? "rotate-180 text-[#18A999]" : ""
                  }`}
                />
              </button>
              <AnimatePresence initial={false}>
                {isOpen && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.2 }}
                  >
                    <div className="border-t border-[#E5EBEF] px-6 py-4 text-sm leading-relaxed text-[#718096]">
                      {faq.a}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>
    </section>
  );
}

export function SupportCtaSection() {
  return (
    <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6 lg:px-8">
      <div className="flex flex-col items-start justify-between gap-6 rounded-3xl border border-[#E5EBEF] bg-white p-8 shadow-sm sm:flex-row sm:items-center sm:p-12">
        <div className="max-w-xl">
          <p className="text-xs font-bold uppercase tracking-widest text-[#18A999]">
            Customer Support
          </p>
          <h2 className="mt-2 font-[family-name:var(--font-jakarta)] text-2xl font-bold text-[#123B50] sm:text-3xl">
            Need help with a transfer or beneficiary verification?
          </h2>
          <p className="mt-2 text-sm text-[#718096]">
            Reach our operations desk directly for settlement references, KYC assistance,
            or compliance inquiries.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Button asChild variant="outline" size="lg">
            <Link href="/contact">Contact Support</Link>
          </Button>
          <Button asChild variant="accent" size="lg">
            <Link href="/register">
              Open Account
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>
      </div>
    </section>
  );
}

