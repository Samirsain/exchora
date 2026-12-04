"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Landmark, CheckCircle2, Download } from "lucide-react";
import { GenericStatusBadge } from "@/components/ui/status-badge";
import { formatDateTime, formatInr, formatUsd } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface PendingPayoutReq {
  id: string;
  referenceCode: string;
  usdAmount: string;
  netInr: string;
  payoutStatus: string;
  beneficiarySnapshot: Record<string, string | null> | null;
  user: { name: string; email: string };
}

interface PayoutHistoryRow {
  id: string;
  payoutProvider: string;
  payoutReference: string | null;
  amount: string;
  status: string;
  receiptNumber: string | null;
  processedAt: string | null;
  createdAt: string;
  exchangeRequest: {
    id: string;
    referenceCode: string;
    user: { name: string; email: string };
  };
  processedBy: { name: string } | null;
}

export function AdminPayoutsClient({
  pendingQueue,
  payouts,
}: {
  pendingQueue: PendingPayoutReq[];
  payouts: PayoutHistoryRow[];
}) {
  const router = useRouter();
  const [providers, setProviders] = useState<Record<string, string>>({});
  const [refs, setRefs] = useState<Record<string, string>>({});
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  async function processPayout(
    exchangeRequestId: string,
    status: "PROCESSING" | "COMPLETED"
  ) {
    setBusyId(exchangeRequestId);
    setErr(null);
    try {
      const res = await fetch("/api/admin/payouts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          exchangeRequestId,
          payoutProvider: providers[exchangeRequestId] || "Authorized Partner IMPS/NEFT",
          payoutReference: refs[exchangeRequestId] || undefined,
          status,
          notes: notes[exchangeRequestId] || undefined,
          idempotencyKey: `${exchangeRequestId}-${status}-${Date.now()}`,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setErr(json.error || "Failed to process payout.");
      } else {
        router.refresh();
      }
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-[family-name:var(--font-jakarta)] text-2xl font-bold text-[#123B50]">
          INR Payout Management
        </h1>
        <p className="text-sm text-[#718096]">
          Only requests with verified USD settlements appear in the payout queue.
          Completed status requires an explicit bank UTR/payout reference.
        </p>
      </div>

      {err && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-700">
          {err}
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Landmark className="h-5 w-5 text-[#18A999]" />
            Verified Pending Payouts ({pendingQueue.length})
          </CardTitle>
          <CardDescription>
            Beneficiary bank account details are masked for restricted security compliance.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {pendingQueue.length === 0 ? (
            <p className="py-6 text-center text-sm text-[#718096]">
              No verified requests awaiting INR payout.
            </p>
          ) : (
            pendingQueue.map((req) => (
              <div
                key={req.id}
                className="space-y-4 rounded-2xl border border-[#E5EBEF] bg-[#F7F9FA] p-5"
              >
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                  <div>
                    <p className="font-mono text-sm font-bold text-[#123B50]">
                      {req.referenceCode} • Net Payout: {formatInr(req.netInr)}
                    </p>
                    <p className="text-xs text-[#718096]">
                      {req.user.name} ({req.user.email}) • USD Verified: {formatUsd(req.usdAmount)}
                    </p>
                    {req.beneficiarySnapshot && (
                      <p className="mt-1 text-xs font-medium text-[#172B3A]">
                        Beneficiary: {req.beneficiarySnapshot.accountHolderName} —{" "}
                        {req.beneficiarySnapshot.bankName}{" "}
                        {req.beneficiarySnapshot.accountNumberMasked} (IFSC:{" "}
                        {req.beneficiarySnapshot.ifscCode})
                      </p>
                    )}
                  </div>
                  <GenericStatusBadge status={req.payoutStatus} />
                </div>

                <div className="grid gap-3 sm:grid-cols-3">
                  <div className="space-y-1">
                    <Label>Payout Partner / Rail</Label>
                    <Input
                      value={providers[req.id] ?? "Authorized Partner IMPS/NEFT"}
                      onChange={(e) =>
                        setProviders({ ...providers, [req.id]: e.target.value })
                      }
                    />
                  </div>
                  <div className="space-y-1">
                    <Label>UTR / Payout Reference</Label>
                    <Input
                      placeholder="UTR-IN-..."
                      value={refs[req.id] || ""}
                      onChange={(e) => setRefs({ ...refs, [req.id]: e.target.value })}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label>Settlement Note</Label>
                    <Input
                      placeholder="Optional note"
                      value={notes[req.id] || ""}
                      onChange={(e) => setNotes({ ...notes, [req.id]: e.target.value })}
                    />
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={busyId === req.id}
                    onClick={() => processPayout(req.id, "PROCESSING")}
                  >
                    Mark Processing
                  </Button>
                  <Button
                    size="sm"
                    variant="accent"
                    disabled={busyId === req.id}
                    onClick={() => processPayout(req.id, "COMPLETED")}
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    Confirm Payout Completed
                  </Button>
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Payout History &amp; Receipts</CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#E5EBEF] text-xs uppercase text-[#718096]">
                <th className="py-3 pr-4">Request ID</th>
                <th className="py-3 pr-4">Customer</th>
                <th className="py-3 pr-4">Provider</th>
                <th className="py-3 pr-4">UTR Reference</th>
                <th className="py-3 pr-4">Amount INR</th>
                <th className="py-3 pr-4">Status</th>
                <th className="py-3 pr-4">Processed By</th>
                <th className="py-3 text-right">Receipt</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5EBEF]">
              {payouts.map((po) => (
                <tr key={po.id}>
                  <td className="py-3.5 pr-4 font-mono text-xs font-bold text-[#123B50]">
                    {po.exchangeRequest.referenceCode}
                  </td>
                  <td className="py-3.5 pr-4 text-xs">{po.exchangeRequest.user.name}</td>
                  <td className="py-3.5 pr-4 text-xs">{po.payoutProvider}</td>
                  <td className="py-3.5 pr-4 font-mono text-xs">
                    {po.payoutReference || "Pending"}
                  </td>
                  <td className="py-3.5 pr-4 font-bold text-[#123B50] tabular-nums">
                    {formatInr(po.amount)}
                  </td>
                  <td className="py-3.5 pr-4">
                    <GenericStatusBadge status={po.status} />
                  </td>
                  <td className="py-3.5 pr-4 text-xs text-[#718096]">
                    {po.processedBy?.name || "System"} •{" "}
                    {formatDateTime(po.processedAt || po.createdAt)}
                  </td>
                  <td className="py-3.5 text-right">
                    <Button asChild size="sm" variant="ghost">
                      <a
                        href={`/api/requests/${po.exchangeRequest.id}/receipt`}
                        target="_blank"
                        rel="noreferrer"
                      >
                        <Download className="h-4 w-4" />
                        {po.receiptNumber || "Receipt"}
                      </a>
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}

