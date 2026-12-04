"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, XCircle, ExternalLink, ShieldAlert } from "lucide-react";
import { GenericStatusBadge } from "@/components/ui/status-badge";
import { formatDateTime, formatUsd } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface PaymentRow {
  id: string;
  paymentProvider: string;
  paymentReference: string | null;
  amount: string;
  proofSignedUrl: string | null;
  verificationStatus: string;
  providerRecordNote: string | null;
  rejectionReason: string | null;
  createdAt: string;
  exchangeRequest: {
    id: string;
    referenceCode: string;
    user: { name: string; email: string };
  };
}

export function AdminPaymentsClient({ payments }: { payments: PaymentRow[] }) {
  const router = useRouter();
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleAction(paymentId: string, action: "VERIFY" | "REJECT") {
    setBusyId(paymentId);
    setError(null);
    const note =
      notes[paymentId] ||
      (action === "VERIFY"
        ? "Verified against partner settlement ledger"
        : "Settlement could not be matched with provider records");
    try {
      const res = await fetch("/api/admin/payments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          paymentId,
          action,
          providerRecordNote: note,
          rejectionReason: action === "REJECT" ? note : undefined,
          idempotencyKey: `${paymentId}-${action}-${Date.now()}`,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setError(json.error || "Payment action failed.");
      } else {
        router.refresh();
      }
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-[family-name:var(--font-jakarta)] text-2xl font-bold text-[#123B50]">
          Payment Verification Records
        </h1>
        <p className="text-sm text-[#718096]">
          Independently reconcile customer USD submissions against authorized partner
          settlement records before authorizing INR payouts.
        </p>
      </div>

      <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
        <span>
          <strong>Compliance Control:</strong> Uploaded customer screenshots are for
          reference only. Always confirm actual bank/escrow settlement before clicking Verify.
        </span>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="space-y-4">
        {payments.length === 0 ? (
          <Card>
            <CardContent className="p-8 text-center text-sm text-[#718096]">
              No payment records submitted yet.
            </CardContent>
          </Card>
        ) : (
          payments.map((p) => (
            <Card key={p.id}>
              <CardHeader className="flex flex-row items-center justify-between pb-3">
                <div>
                  <CardTitle className="font-mono text-base">
                    {p.exchangeRequest.referenceCode} — {formatUsd(p.amount)}
                  </CardTitle>
                  <CardDescription>
                    {p.exchangeRequest.user.name} ({p.exchangeRequest.user.email}) •{" "}
                    {p.paymentProvider} • Ref: {p.paymentReference || "N/A"} •{" "}
                    {formatDateTime(p.createdAt)}
                  </CardDescription>
                </div>
                <GenericStatusBadge status={p.verificationStatus} />
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex flex-wrap items-center gap-4 text-xs">
                  {p.proofSignedUrl ? (
                    <a
                      href={p.proofSignedUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5EBEF] bg-[#F7F9FA] px-3 py-1.5 font-semibold text-[#123B50] hover:border-[#18A999]"
                    >
                      Inspect Private Proof Document
                      <ExternalLink className="h-3.5 w-3.5 text-[#18A999]" />
                    </a>
                  ) : (
                    <span className="text-[#718096]">No proof file attached</span>
                  )}
                  {p.providerRecordNote && (
                    <span className="text-[#718096]">
                      Record Note: <strong>{p.providerRecordNote}</strong>
                    </span>
                  )}
                </div>

                {p.verificationStatus === "SUBMITTED" && (
                  <div className="flex flex-col gap-3 rounded-xl border border-[#E5EBEF] bg-[#F7F9FA] p-4 sm:flex-row sm:items-end">
                    <div className="flex-1 space-y-1">
                      <Label>Partner Settlement Ledger Note / Reference</Label>
                      <Input
                        placeholder="e.g. Confirmed in partner escrow batch #SET-412"
                        value={notes[p.id] || ""}
                        onChange={(e) => setNotes({ ...notes, [p.id]: e.target.value })}
                      />
                    </div>
                    <div className="flex gap-2">
                      <Button
                        variant="accent"
                        size="sm"
                        disabled={busyId === p.id}
                        onClick={() => handleAction(p.id, "VERIFY")}
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        Verify Settlement
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={busyId === p.id}
                        onClick={() => handleAction(p.id, "REJECT")}
                      >
                        <XCircle className="h-4 w-4 text-red-600" />
                        Reject Proof
                      </Button>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}

