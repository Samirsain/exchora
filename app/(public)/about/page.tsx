import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { SupportCtaSection } from "@/components/public/HomeSections";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { Lock, Shield, Scale } from "lucide-react";

export default function AboutPage() {
  return (
    <div>
      <section className="border-b border-[#E5EBEF] bg-white py-16">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <Badge variant="navy">About Exchora</Badge>
          <h1 className="mt-4 font-[family-name:var(--font-jakarta)] text-4xl font-extrabold tracking-tight text-[#123B50]">
            Your Dollars. Your Rupees. Simplified.
          </h1>
          <p className="mt-4 text-lg leading-relaxed text-[#718096]">
            Exchora was built to eliminate opaque conversion spreads and fragmented
            tracking in USD-to-INR transfers—pairing live, administrator-published rates
            with deterministic decimal calculation, quote locking, and compliance-first
            settlement verification.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid gap-6 md:grid-cols-3">
          <Card>
            <CardContent className="space-y-3 p-6">
              <Lock className="h-6 w-6 text-[#18A999]" />
              <h2 className="text-base font-bold text-[#123B50]">Quote Integrity</h2>
              <p className="text-sm text-[#718096]">
                Every submitted request stores its own locked rate and fee structure in
                exact decimal precision, isolated from subsequent rate updates.
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="space-y-3 p-6">
              <Shield className="h-6 w-6 text-[#18A999]" />
              <h2 className="text-base font-bold text-[#123B50]">
                Independent Verification
              </h2>
              <p className="text-sm text-[#718096]">
                Payouts are only initiated once payment is reconciled against authorized
                financial partner settlement records.
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="space-y-3 p-6">
              <Scale className="h-6 w-6 text-[#18A999]" />
              <h2 className="text-base font-bold text-[#123B50]">
                Regulatory Alignment
              </h2>
              <p className="text-sm text-[#718096]">
                Designed around FEMA, RBI, KYC/AML, and authorized dealer partner
                settlement controls with full action audit logging.
              </p>
            </CardContent>
          </Card>
        </div>

        <div className="mt-10 rounded-2xl border border-[#E5EBEF] bg-white p-8">
          <BrandLogo variant="primary" size="md" />
          <p className="mt-4 text-sm leading-relaxed text-[#718096]">
            Note on Operational Architecture: Exchora provides request management, quote
            locking, verification workflows, and auditable payout tracking. Cross-border
            funds collection and INR disbursement are executed exclusively via regulated
            banking and authorized remittance partners.
          </p>
        </div>
      </section>

      <SupportCtaSection />
    </div>
  );
}

