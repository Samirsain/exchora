import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default function CompliancePage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
      <Badge variant="teal">Compliance &amp; Regulatory</Badge>
      <h1 className="mt-3 font-[family-name:var(--font-jakarta)] text-3xl font-extrabold text-[#123B50]">
        FEMA, RBI &amp; AML Compliance Framework
      </h1>
      <Card className="mt-8">
        <CardContent className="space-y-4 p-8 text-sm leading-relaxed text-[#172B3A]">
          <p>
            Before any live cross-border money movement occurs, operations must operate
            within authorized legal structures verifying compliance with:
          </p>
          <ul className="list-disc space-y-2 pl-5 text-[#718096]">
            <li>Foreign Exchange Management Act (FEMA) &amp; Reserve Bank of India (RBI) directives</li>
            <li>Authorized Dealer (AD Category) bank &amp; regulated remittance partner arrangements</li>
            <li>Applicable Payment Aggregator and payment service rules</li>
            <li>Know Your Customer (KYC) and Anti-Money Laundering (AML) verification</li>
            <li>Applicable tax withholding, TCS/GST reporting, and statutory audit logs</li>
          </ul>
          <p className="rounded-xl border border-[#E5EBEF] bg-[#F7F9FA] p-4 text-xs text-[#718096]">
            Important: Uploaded customer screenshots are never treated as proof of
            settlement. Independent verification against partner settlement records is
            mandatory prior to payout release.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

