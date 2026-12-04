"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Lock, ArrowRight, Plus, Landmark, AlertCircle } from "lucide-react";
import { calculateExchangeQuote } from "@/lib/exchange/calculator";
import type { PublicRateDisplay } from "@/lib/exchange/service";
import { formatInr, formatUsd } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

interface SavedBeneficiary {
  id: string;
  accountHolderName: string;
  bankName: string;
  accountNumberMasked: string;
  ifscCode: string;
  upiId: string | null;
  isDefault: boolean;
}

export function CreateExchangeForm({
  initialUsd,
  rateData,
  beneficiaries,
}: {
  initialUsd?: string;
  rateData: PublicRateDisplay | null;
  beneficiaries: SavedBeneficiary[];
}) {
  const router = useRouter();
  const [usdAmount, setUsdAmount] = useState(initialUsd || "100");
  const [selectedBeneficiaryId, setSelectedBeneficiaryId] = useState<string>(
    beneficiaries.find((b) => b.isDefault)?.id || beneficiaries[0]?.id || "new"
  );
  const [holderName, setHolderName] = useState("");
  const [bankName, setBankName] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [ifscCode, setIfscCode] = useState("");
  const [upiId, setUpiId] = useState("");
  const [customerNote, setCustomerNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const quote = useMemo(() => {
    if (!rateData) return calculateExchangeQuote(usdAmount, null);
    return calculateExchangeQuote(usdAmount, {
      id: rateData.id ?? undefined,
      rate: rateData.rate,
      feeType: rateData.feeType,
      feeValue: rateData.feeValue,
      minAmount: rateData.minAmount,
      maxAmount: rateData.maxAmount,
      isActive: rateData.isActive,
      isServiceEnabled: rateData.isServiceEnabled,
      effectiveFrom: rateData.effectiveFrom,
      expiresAt: rateData.expiresAt,
    });
  }, [usdAmount, rateData]);

  async function submitRequest(submitImmediately: boolean) {
    setSubmitting(true);
    setError(null);
    try {
      const payload: Record<string, unknown> = {
        usdAmount,
        customerNote,
        submitImmediately,
        idempotencyKey:
          typeof crypto !== "undefined" && crypto.randomUUID
            ? crypto.randomUUID()
            : `${Date.now()}-${Math.random()}`,
      };

      if (selectedBeneficiaryId === "new") {
        if (!holderName.trim() || !bankName.trim() || !accountNumber.trim() || !ifscCode.trim()) {
          setError("Please complete all required INR beneficiary bank fields.");
          setSubmitting(false);
          return;
        }
        payload.newBeneficiary = {
          accountHolderName: holderName.trim(),
          bankName: bankName.trim(),
          accountNumber: accountNumber.trim(),
          ifscCode: ifscCode.trim().toUpperCase(),
          upiId: upiId.trim(),
          isDefault: beneficiaries.length === 0,
        };
      } else {
        payload.beneficiaryId = selectedBeneficiaryId;
      }

      const res = await fetch("/api/requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setError(json.error || "Unable to create exchange request.");
        return;
      }

      router.push(`/dashboard/transactions/${json.data.request.id}`);
      router.refresh();
    } catch {
      setError("Network error while creating exchange request.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <div className="space-y-6 lg:col-span-7">
        <Card>
          <CardHeader>
            <CardTitle>Create USD to INR Exchange Request</CardTitle>
            <CardDescription>
              The server independently verifies the active rate and locks it to your
              transaction upon submission.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="req-usd">USD Amount to Exchange</Label>
              <div className="relative">
                <span className="pointer-events-none absolute left-3.5 top-2.5 text-base font-bold text-[#123B50]">
                  $
                </span>
                <Input
                  id="req-usd"
                  type="number"
                  inputMode="decimal"
                  step="0.01"
                  value={usdAmount}
                  onChange={(e) => setUsdAmount(e.target.value)}
                  className="h-12 pl-8 text-lg font-bold tabular-nums"
                />
              </div>
              {rateData && (
                <p className="text-xs text-[#718096]">
                  Permitted corridor: {formatUsd(rateData.minAmount)} –{" "}
                  {formatUsd(rateData.maxAmount)}
                </p>
              )}
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label>INR Payout Beneficiary Bank Account</Label>
                <button
                  type="button"
                  onClick={() => setSelectedBeneficiaryId("new")}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#18A999] hover:underline cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add New Bank Account
                </button>
              </div>

              {beneficiaries.length > 0 && (
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {beneficiaries.map((b) => (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => setSelectedBeneficiaryId(b.id)}
                      className={`rounded-xl border p-3.5 text-left transition-colors cursor-pointer ${
                        selectedBeneficiaryId === b.id
                          ? "border-[#18A999] bg-[#18A999]/8"
                          : "border-[#E5EBEF] bg-white hover:bg-[#F7F9FA]"
                      }`}
                    >
                      <div className="flex items-center gap-2 font-bold text-sm text-[#123B50]">
                        <Landmark className="h-4 w-4 text-[#18A999]" />
                        {b.bankName}
                      </div>
                      <p className="mt-1 text-xs text-[#172B3A]">{b.accountHolderName}</p>
                      <p className="text-xs font-mono text-[#718096]">
                        {b.accountNumberMasked} • {b.ifscCode}
                      </p>
                    </button>
                  ))}
                </div>
              )}

              {selectedBeneficiaryId === "new" && (
                <div className="grid gap-3 rounded-xl border border-[#E5EBEF] bg-[#F7F9FA] p-4 sm:grid-cols-2">
                  <div className="space-y-1 sm:col-span-2">
                    <Label htmlFor="ben-holder">Account Holder Name</Label>
                    <Input
                      id="ben-holder"
                      value={holderName}
                      onChange={(e) => setHolderName(e.target.value)}
                      placeholder="Full Name as per Bank"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="ben-bank">Bank Name</Label>
                    <Input
                      id="ben-bank"
                      value={bankName}
                      onChange={(e) => setBankName(e.target.value)}
                      placeholder="HDFC Bank"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="ben-ifsc">IFSC Code</Label>
                    <Input
                      id="ben-ifsc"
                      autoCapitalize="characters"
                      value={ifscCode}
                      onChange={(e) => setIfscCode(e.target.value.toUpperCase())}
                      placeholder="HDFC0001234"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="ben-acct">Account Number</Label>
                    <Input
                      id="ben-acct"
                      inputMode="numeric"
                      value={accountNumber}
                      onChange={(e) => setAccountNumber(e.target.value)}
                      placeholder="50100492817419"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="ben-upi">UPI ID (Optional)</Label>
                    <Input
                      id="ben-upi"
                      value={upiId}
                      onChange={(e) => setUpiId(e.target.value)}
                      placeholder="name@okhdfcbank"
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="req-note">Notes / Settlement Reference Context (Optional)</Label>
              <Textarea
                id="req-note"
                value={customerNote}
                onChange={(e) => setCustomerNote(e.target.value)}
                placeholder="Any optional reference notes for compliance verification..."
              />
            </div>

            {!quote.valid && (
              <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{quote.message}</span>
              </div>
            )}

            {error && (
              <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                {error}
              </div>
            )}

            {/* Mobile Live Payout Preview Before CTA */}
            <div className="rounded-xl border border-[#18A999]/30 bg-[#18A999]/6 p-4 lg:hidden">
              <div className="flex items-center justify-between text-xs text-[#718096]">
                <span>Net INR Payout ({rateData ? `₹${Number(rateData.rate).toFixed(2)}/USD` : "—"})</span>
                <span className="tabular-nums">
                  {quote.valid ? `Fee ${formatInr(quote.serviceFee)}` : ""}
                </span>
              </div>
              <p className="mt-1 text-2xl font-extrabold text-[#123B50] tabular-nums">
                {quote.valid ? formatInr(quote.netInr) : "₹0.00"}
              </p>
            </div>

            <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:flex-wrap">
              <Button
                type="button"
                variant="accent"
                size="lg"
                className="min-h-12 w-full sm:w-auto"
                disabled={!quote.valid || submitting}
                onClick={() => submitRequest(true)}
              >
                <span>{submitting ? "Submitting..." : "Submit & Lock Rate"}</span>
                <ArrowRight className="h-4 w-4" />
              </Button>
              <Button
                type="button"
                variant="outline"
                size="lg"
                className="min-h-11 w-full sm:w-auto"
                disabled={!quote.valid || submitting}
                onClick={() => submitRequest(false)}
              >
                Save as Draft
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Live Quote Summary */}
      <div className="lg:col-span-5">
        <Card className="sticky top-24">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Lock className="h-4 w-4 text-[#18A999]" />
              Quote Summary
            </CardTitle>
            <CardDescription>
              Calculated using decimal precision; locked on submission.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="flex justify-between text-[#718096]">
              <span>You Send</span>
              <span className="font-bold text-[#123B50] tabular-nums">
                {quote.valid ? formatUsd(quote.usdAmount) : "—"}
              </span>
            </div>
            <div className="flex justify-between text-[#718096]">
              <span>Applied Exchange Rate</span>
              <span className="font-semibold text-[#172B3A] tabular-nums">
                {rateData ? `1 USD = ₹${Number(rateData.rate).toFixed(4)}` : "—"}
              </span>
            </div>
            <div className="flex justify-between text-[#718096]">
              <span>Gross INR</span>
              <span className="font-semibold text-[#172B3A] tabular-nums">
                {quote.valid ? formatInr(quote.grossInr) : "—"}
              </span>
            </div>
            <div className="flex justify-between text-[#718096]">
              <span>Service Charge</span>
              <span className="font-semibold text-[#172B3A] tabular-nums">
                {quote.valid ? `- ${formatInr(quote.serviceFee)}` : "—"}
              </span>
            </div>
            <div className="mt-4 flex items-center justify-between border-t border-[#E5EBEF] pt-4">
              <span className="font-bold text-[#123B50]">Final Net INR</span>
              <span className="text-2xl font-extrabold text-[#18A999] tabular-nums">
                {quote.valid ? formatInr(quote.netInr) : "—"}
              </span>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

