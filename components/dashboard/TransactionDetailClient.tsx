"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  FileText,
  Upload,
  CheckCircle2,
  Clock,
  ExternalLink,
  Ban,
  Send,
  Download,
} from "lucide-react";
import { RequestStatusBadge, GenericStatusBadge } from "@/components/ui/status-badge";
import { REQUEST_STATUS_LABELS, canCustomerCancel } from "@/lib/auth/permissions";
import { formatDateTime, formatInr, formatUsd } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { RequestStatus } from "@prisma/client";

interface RequestDetailProps {
  request: {
    id: string;
    referenceCode: string;
    usdAmount: string;
    exchangeRate: string;
    grossInr: string;
    serviceFee: string;
    netInr: string;
    feeType: string;
    status: RequestStatus;
    paymentStatus: string;
    payoutStatus: string;
    paymentInstructions: string | null;
    adminNoteVisible: string | null;
    customerNote: string | null;
    beneficiarySnapshot: Record<string, string | null> | null;
    rateLockedAt: string;
    createdAt: string;
    payments: Array<{
      id: string;
      paymentProvider: string;
      paymentReference: string | null;
      amount: string;
      proofFileName: string | null;
      proofSignedUrl: string | null;
      verificationStatus: string;
      rejectionReason: string | null;
      createdAt: string;
    }>;
    payouts: Array<{
      id: string;
      payoutProvider: string;
      payoutReference: string | null;
      amount: string;
      status: string;
      receiptNumber: string | null;
      processedAt: string | null;
    }>;
    history: Array<{
      id: string;
      oldStatus: RequestStatus | null;
      newStatus: RequestStatus;
      changedByRole: string;
      note: string | null;
      createdAt: string;
    }>;
  };
  approvedProviders: string[];
}

export function TransactionDetailClient({
  request,
  approvedProviders,
}: RequestDetailProps) {
  const router = useRouter();
  const [provider, setProvider] = useState(approvedProviders[0] || "Authorized Wire Transfer");
  const [paymentRef, setPaymentRef] = useState("");
  const [uploading, setUploading] = useState(false);
  const [proof, setProof] = useState<{
    storagePath: string;
    fileName: string;
    mimeType: string;
  } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const canUploadPayment =
    request.status === "AWAITING_USD_PAYMENT" || request.status === "SUBMITTED";

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("folder", "payment-proofs");
      const res = await fetch("/api/uploads", { method: "POST", body: fd });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setError(json.error || "File upload failed.");
      } else {
        setProof(json.data);
      }
    } catch {
      setError("Upload error. Ensure file is PDF, PNG, JPG, or WEBP under 5 MB.");
    } finally {
      setUploading(false);
    }
  }

  async function handleSubmitPayment(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch(`/api/requests/${request.id}/payment`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          paymentProvider: provider,
          paymentReference: paymentRef,
          amountUsd: request.usdAmount,
          proofUrl: proof?.storagePath || null,
          proofFileName: proof?.fileName || null,
          proofMimeType: proof?.mimeType || null,
          idempotencyKey:
            typeof crypto !== "undefined" && crypto.randomUUID
              ? crypto.randomUUID()
              : `${Date.now()}`,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setError(json.error || "Unable to submit payment details.");
      } else {
        setSuccessMsg("Payment proof submitted. Our team will verify against partner settlement records.");
        router.refresh();
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function handleLifecycleAction(action: "CANCEL" | "SUBMIT_DRAFT") {
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch(`/api/requests/${request.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setError(json.error || "Action failed.");
      } else {
        router.refresh();
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="font-mono text-2xl font-bold text-[#123B50]">
              {request.referenceCode}
            </h1>
            <RequestStatusBadge status={request.status} />
          </div>
          <p className="mt-1 text-xs text-[#718096]">
            Created {formatDateTime(request.createdAt)} • Rate locked{" "}
            {formatDateTime(request.rateLockedAt)}
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          {request.status === "DRAFT" && (
            <Button
              variant="accent"
              size="sm"
              disabled={submitting}
              onClick={() => handleLifecycleAction("SUBMIT_DRAFT")}
            >
              <Send className="h-4 w-4" />
              Submit Draft
            </Button>
          )}
          {canCustomerCancel(request.status) && (
            <Button
              variant="outline"
              size="sm"
              disabled={submitting}
              onClick={() => handleLifecycleAction("CANCEL")}
            >
              <Ban className="h-4 w-4 text-red-600" />
              Cancel Request
            </Button>
          )}
          <Button asChild variant="outline" size="sm">
            <a href={`/api/requests/${request.id}/receipt`} target="_blank" rel="noreferrer">
              <Download className="h-4 w-4" />
              Transaction Receipt
            </a>
          </Button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}
      {successMsg && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
          {successMsg}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Financial Summary & Payment Instructions */}
        <div className="space-y-6 lg:col-span-7">
          <Card>
            <CardHeader>
              <CardTitle>Locked Conversion Breakdown</CardTitle>
              <CardDescription>
                This transaction preserves its locked conversion terms permanently.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="flex justify-between py-1">
                <span className="text-[#718096]">USD Submitted</span>
                <span className="font-bold text-[#123B50] tabular-nums">
                  {formatUsd(request.usdAmount)}
                </span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-[#718096]">Locked Exchange Rate</span>
                <span className="font-semibold tabular-nums">
                  1 USD = ₹{Number(request.exchangeRate).toFixed(4)}
                </span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-[#718096]">Gross INR</span>
                <span className="font-semibold tabular-nums">
                  {formatInr(request.grossInr)}
                </span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-[#718096]">Service Charge ({request.feeType})</span>
                <span className="font-semibold tabular-nums">
                  - {formatInr(request.serviceFee)}
                </span>
              </div>
              <div className="flex justify-between border-t border-[#E5EBEF] pt-3">
                <span className="font-bold text-[#123B50]">Final Net INR Payout</span>
                <span className="text-xl font-extrabold text-[#18A999] tabular-nums">
                  {formatInr(request.netInr)}
                </span>
              </div>
              {request.beneficiarySnapshot && (
                <div className="mt-4 rounded-xl border border-[#E5EBEF] bg-[#F7F9FA] p-4 text-xs">
                  <p className="font-bold text-[#123B50]">INR Beneficiary Account</p>
                  <p className="mt-1 text-[#172B3A]">
                    {request.beneficiarySnapshot.accountHolderName} —{" "}
                    {request.beneficiarySnapshot.bankName} (
                    {request.beneficiarySnapshot.accountNumberMasked})
                  </p>
                  <p className="text-[#718096]">
                    IFSC: {request.beneficiarySnapshot.ifscCode}
                    {request.beneficiarySnapshot.upiId
                      ? ` • UPI: ${request.beneficiarySnapshot.upiId}`
                      : ""}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          {request.adminNoteVisible && (
            <Card className="border-[#18A999]/30">
              <CardHeader>
                <CardTitle className="text-base">Admin Notes</CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-[#172B3A]">
                {request.adminNoteVisible}
              </CardContent>
            </Card>
          )}

          {canUploadPayment && (
            <Card>
              <CardHeader>
                <CardTitle>Payment Instructions &amp; Proof Upload</CardTitle>
                <CardDescription>
                  {request.paymentInstructions ||
                    "Submit your authorized payment reference and confirmation document."}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSubmitPayment} className="space-y-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="pay-provider">Approved Payment Provider</Label>
                    <select
                      id="pay-provider"
                      value={provider}
                      onChange={(e) => setProvider(e.target.value)}
                      className="flex h-10 w-full rounded-lg border border-[#E5EBEF] bg-white px-3 text-sm text-[#172B3A]"
                    >
                      {approvedProviders.map((p) => (
                        <option key={p} value={p}>
                          {p}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="pay-ref">Payment Reference / Wire Confirmation ID</Label>
                    <Input
                      id="pay-ref"
                      required
                      value={paymentRef}
                      onChange={(e) => setPaymentRef(e.target.value)}
                      placeholder="e.g. WIRE-US-9928412"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="pay-proof">Payment Confirmation Document (PDF/PNG/JPG, max 5MB)</Label>
                    <div className="flex items-center gap-3">
                      <Input
                        id="pay-proof"
                        type="file"
                        accept=".pdf,.png,.jpg,.jpeg,.webp"
                        onChange={handleFileChange}
                        disabled={uploading}
                      />
                    </div>
                    {uploading && (
                      <p className="text-xs text-[#718096]">Uploading encrypted document...</p>
                    )}
                    {proof && (
                      <p className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                        <CheckCircle2 className="h-4 w-4" />
                        Uploaded: {proof.fileName}
                      </p>
                    )}
                  </div>

                  <Button type="submit" variant="accent" disabled={submitting || uploading}>
                    <Upload className="h-4 w-4" />
                    {submitting ? "Submitting Payment..." : "Submit Payment Proof"}
                  </Button>
                </form>
              </CardContent>
            </Card>
          )}

          {request.payments.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Submitted Payments</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {request.payments.map((p) => (
                  <div
                    key={p.id}
                    className="flex flex-col justify-between gap-2 rounded-xl border border-[#E5EBEF] bg-[#F7F9FA] p-4 sm:flex-row sm:items-center"
                  >
                    <div className="space-y-1 text-xs">
                      <p className="font-bold text-[#123B50]">
                        {p.paymentProvider} • Ref: {p.paymentReference || "N/A"}
                      </p>
                      <p className="text-[#718096]">
                        Amount: {formatUsd(p.amount)} • {formatDateTime(p.createdAt)}
                      </p>
                      {p.rejectionReason && (
                        <p className="text-red-600">Reason: {p.rejectionReason}</p>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <GenericStatusBadge status={p.verificationStatus} />
                      {p.proofSignedUrl && (
                        <a
                          href={p.proofSignedUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#18A999] hover:underline"
                        >
                          <FileText className="h-3.5 w-3.5" />
                          Proof
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

          {request.payouts.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">INR Payout Records</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {request.payouts.map((po) => (
                  <div
                    key={po.id}
                    className="flex items-center justify-between rounded-xl border border-[#E5EBEF] bg-[#F7F9FA] p-4 text-xs"
                  >
                    <div>
                      <p className="font-bold text-[#123B50]">
                        {po.payoutProvider} — {formatInr(po.amount)}
                      </p>
                      <p className="text-[#718096]">
                        UTR / Ref: {po.payoutReference || "Pending"} • Receipt:{" "}
                        {po.receiptNumber || "Pending"}
                      </p>
                    </div>
                    <GenericStatusBadge status={po.status} />
                  </div>
                ))}
              </CardContent>
            </Card>
          )}
        </div>

        {/* Auditable Timeline */}
        <div className="lg:col-span-5">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Clock className="h-4 w-4 text-[#18A999]" />
                Request Timeline
              </CardTitle>
              <CardDescription>
                Chronological history of every status change.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ol className="relative space-y-5 border-l border-[#E5EBEF] pl-5">
                {request.history.map((h) => (
                  <li key={h.id} className="relative">
                    <span className="absolute -left-[25px] top-1 flex h-2.5 w-2.5 rounded-full bg-[#18A999] ring-4 ring-white" />
                    <p className="text-xs font-bold text-[#123B50]">
                      {REQUEST_STATUS_LABELS[h.newStatus]}
                    </p>
                    {h.note && (
                      <p className="mt-1 text-xs leading-relaxed text-[#718096]">
                        {h.note}
                      </p>
                    )}
                    <p className="mt-1 text-[11px] text-[#718096]/80">
                      {formatDateTime(h.createdAt)} • {h.changedByRole}
                    </p>
                  </li>
                ))}
              </ol>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

