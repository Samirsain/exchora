import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
      <Badge variant="navy">Privacy Policy</Badge>
      <h1 className="mt-3 font-[family-name:var(--font-jakarta)] text-3xl font-extrabold text-[#123B50]">
        Data Protection &amp; Privacy
      </h1>
      <Card className="mt-8">
        <CardContent className="space-y-4 p-8 text-sm leading-relaxed text-[#172B3A]">
          <p>
            Exchora collects account registration details, beneficiary bank records,
            KYC verification documents, and transaction proof strictly for operating and
            auditing USD-to-INR exchange requests.
          </p>
          <p>
            <strong>Private Document Storage:</strong> Payment confirmation proofs and
            KYC documents are stored in private, access-controlled storage buckets and
            accessible only via time-limited authorized URLs to the document owner and
            authorized compliance administrators.
          </p>
          <p>
            <strong>Sensitive Data Protection:</strong> Passwords are hashed using
            salted bcrypt, sensitive bank account numbers and two-factor secrets are
            encrypted at rest with AES-256-GCM, and administrative actions are recorded
            in immutable activity logs.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

