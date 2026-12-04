import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
      <Badge variant="navy">Legal Policy</Badge>
      <h1 className="mt-3 font-[family-name:var(--font-jakarta)] text-3xl font-extrabold text-[#123B50]">
        Terms &amp; Conditions
      </h1>
      <Card className="mt-8">
        <CardContent className="space-y-4 p-8 text-sm leading-relaxed text-[#172B3A]">
          <p>
            Exchora provides a request calculation, quote-locking, verification, and
            transaction tracking platform for USD-to-INR currency exchanges.
          </p>
          <p>
            <strong>Rate Locking:</strong> Each submitted exchange request permanently
            stores the active USD/INR conversion rate and service fee effective at the
            exact timestamp of submission. Subsequent rate updates apply only to new
            requests.
          </p>
          <p>
            <strong>Authorized Settlement:</strong> Cross-border funds collection and INR
            payouts are executed exclusively through regulated financial partners and
            authorized dealer banks. Exchora does not guarantee settlement timelines
            beyond verified partner processing windows.
          </p>
          <p>
            <strong>Verification &amp; Compliance:</strong> Users must provide accurate
            account, payment reference, and beneficiary details. Exchora reserves the right to pause,
            reject, or refund requests failing independent settlement verification or
            compliance checks.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

