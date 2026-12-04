import Link from "next/link";
import { HowItWorksSection, SupportCtaSection } from "@/components/public/HomeSections";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ArrowRight, ShieldCheck } from "lucide-react";

const STATUS_JOURNEY = [
  "Submitted & Rate Locked",
  "Awaiting USD Payment",
  "Payment Proof Submitted",
  "Under Independent Verification",
  "Payment Verified",
  "Processing INR Payout",
  "Completed & Receipt Issued",
];

export default function HowItWorksPage() {
  return (
    <div>
      <section className="border-b border-[#E5EBEF] bg-white py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Badge variant="teal">Transparent Process</Badge>
          <h1 className="mt-4 max-w-3xl font-[family-name:var(--font-jakarta)] text-4xl font-extrabold tracking-tight text-[#123B50]">
            How Exchora executes USD-to-INR exchanges
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-[#718096]">
            From instant decimal-accurate calculation to independent partner settlement
            verification and verified INR payouts, every step is recorded in an immutable
            timeline.
          </p>
          <div className="mt-7 flex gap-3">
            <Button asChild variant="accent">
              <Link href="/dashboard/exchange">
                Start Exchange Request
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/legal/compliance">View Compliance Framework</Link>
            </Button>
          </div>
        </div>
      </section>

      <HowItWorksSection />

      <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6 lg:px-8">
        <Card>
          <CardContent className="p-8">
            <div className="flex items-center gap-2.5 text-sm font-bold text-[#123B50]">
              <ShieldCheck className="h-5 w-5 text-[#18A999]" />
              Audited Transaction Lifecycle
            </div>
            <p className="mt-2 text-sm text-[#718096]">
              Your dashboard displays real-time status transitions so you always know
              whether a transfer is awaiting payment, under verification, or settled.
            </p>
            <div className="mt-6 flex flex-wrap gap-2.5">
              {STATUS_JOURNEY.map((stage, i) => (
                <div
                  key={stage}
                  className="flex items-center gap-2 rounded-xl border border-[#E5EBEF] bg-[#F7F9FA] px-3.5 py-2 text-xs font-semibold text-[#123B50]"
                >
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#18A999] text-[10px] font-bold text-white">
                    {i + 1}
                  </span>
                  {stage}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </section>

      <SupportCtaSection />
    </div>
  );
}

