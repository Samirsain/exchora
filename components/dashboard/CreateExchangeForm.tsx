"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Lock, ArrowRight, Plus, Landmark, DollarSign } from "lucide-react";
import { Card } from "@astryxdesign/core/Card";
import { Stack, HStack } from "@astryxdesign/core/Stack";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { TextArea } from "@astryxdesign/core/TextArea";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { calculateExchangeQuote } from "@/lib/exchange/calculator";
import type { PublicRateDisplay } from "@/lib/exchange/service";
import { formatInr, formatUsd } from "@/lib/utils";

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
      <div className="lg:col-span-7">
        <Card padding={6} elevation="low">
          <Stack gap={6}>
            <Stack gap={1}>
              <Heading level={1}>Create USD to INR Exchange Request</Heading>
              <Text color="secondary">
                The server independently verifies the active rate and locks it to your
                transaction upon submission.
              </Text>
            </Stack>

            <TextInput
              label="USD Amount to Exchange"
              htmlName="usdAmount"
              type="text"
              inputMode="decimal"
              enterKeyHint="next"
              size="lg"
              isRequired
              startIcon={<DollarSign className="h-4 w-4 text-[#123B50]" />}
              description={
                rateData
                  ? `Permitted corridor: ${formatUsd(rateData.minAmount)} – ${formatUsd(rateData.maxAmount)}`
                  : undefined
              }
              value={usdAmount}
              onChange={setUsdAmount}
            />

            <Stack gap={3}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Text type="label" weight="semibold">
                  INR Payout Beneficiary Bank Account
                </Text>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  icon={<Plus className="h-3.5 w-3.5" />}
                  label="Add New Bank Account"
                  onClick={() => setSelectedBeneficiaryId("new")}
                />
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
                      <div className="flex items-center gap-2 text-sm font-bold text-[#123B50]">
                        <Landmark className="h-4 w-4 text-[#18A999]" />
                        {b.bankName}
                      </div>
                      <p className="mt-1 text-xs text-[#172B3A]">{b.accountHolderName}</p>
                      <p className="font-mono text-xs text-[#718096]">
                        {b.accountNumberMasked} • {b.ifscCode}
                      </p>
                    </button>
                  ))}
                </div>
              )}

              {selectedBeneficiaryId === "new" && (
                <div className="grid gap-3 rounded-xl border border-[#E5EBEF] bg-[#F7F9FA] p-4 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <TextInput
                      label="Account Holder Name"
                      htmlName="accountHolderName"
                      autoCapitalize="words"
                      isRequired
                      size="lg"
                      placeholder="Full Name as per Bank"
                      value={holderName}
                      onChange={setHolderName}
                    />
                  </div>
                  <TextInput
                    label="Bank Name"
                    htmlName="bankName"
                    autoCapitalize="words"
                    isRequired
                    size="lg"
                    placeholder="HDFC Bank"
                    value={bankName}
                    onChange={setBankName}
                  />
                  <TextInput
                    label="IFSC Code"
                    htmlName="ifscCode"
                    autoCapitalize="characters"
                    hasAutoCorrect={false}
                    isRequired
                    size="lg"
                    placeholder="HDFC0001234"
                    value={ifscCode}
                    onChange={(v) => setIfscCode(v.toUpperCase())}
                  />
                  <TextInput
                    label="Account Number"
                    htmlName="accountNumber"
                    inputMode="numeric"
                    isRequired
                    size="lg"
                    placeholder="50100492817419"
                    value={accountNumber}
                    onChange={setAccountNumber}
                  />
                  <TextInput
                    label="UPI ID"
                    htmlName="upiId"
                    isOptional
                    autoCapitalize="none"
                    hasAutoCorrect={false}
                    size="lg"
                    placeholder="name@okhdfcbank"
                    value={upiId}
                    onChange={setUpiId}
                  />
                </div>
              )}
            </Stack>

            <TextArea
              label="Notes / Settlement Reference Context"
              htmlName="customerNote"
              isOptional
              rows={3}
              placeholder="Any optional reference notes for settlement tracking..."
              value={customerNote}
              onChange={setCustomerNote}
            />

            {!quote.valid && <Banner status="warning" title={quote.message} />}
            {error && <Banner status="error" title={error} />}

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

            <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:flex-wrap">
              <Button
                type="button"
                variant="primary"
                size="lg"
                isLoading={submitting}
                isDisabled={!quote.valid || submitting}
                onClick={() => submitRequest(true)}
                endContent={<ArrowRight className="h-4 w-4" />}
                label={submitting ? "Submitting..." : "Submit & Lock Rate"}
              />
              <Button
                type="button"
                variant="secondary"
                size="lg"
                isDisabled={!quote.valid || submitting}
                onClick={() => submitRequest(false)}
                label="Save as Draft"
              />
            </div>
          </Stack>
        </Card>
      </div>

      {/* Live Quote Summary */}
      <div className="lg:col-span-5">
        <div className="sticky top-24">
          <Card padding={6} elevation="low">
            <Stack gap={4}>
              <Stack gap={1}>
                <HStack gap={2} vAlign="center">
                  <Lock className="h-4 w-4 text-[#18A999]" />
                  <Heading level={2}>Quote Summary</Heading>
                </HStack>
                <Text color="secondary">
                  Calculated using decimal precision; locked on submission.
                </Text>
              </Stack>

              <Stack gap={3}>
                <div className="flex justify-between text-sm text-[#718096]">
                  <span>You Send</span>
                  <span className="font-bold text-[#123B50] tabular-nums">
                    {quote.valid ? formatUsd(quote.usdAmount) : "—"}
                  </span>
                </div>
                <div className="flex justify-between text-sm text-[#718096]">
                  <span>Applied Exchange Rate</span>
                  <span className="font-semibold text-[#172B3A] tabular-nums">
                    {rateData ? `1 USD = ₹${Number(rateData.rate).toFixed(4)}` : "—"}
                  </span>
                </div>
                <div className="flex justify-between text-sm text-[#718096]">
                  <span>Gross INR</span>
                  <span className="font-semibold text-[#172B3A] tabular-nums">
                    {quote.valid ? formatInr(quote.grossInr) : "—"}
                  </span>
                </div>
                <div className="flex justify-between text-sm text-[#718096]">
                  <span>Service Charge</span>
                  <span className="font-semibold text-[#172B3A] tabular-nums">
                    {quote.valid ? `- ${formatInr(quote.serviceFee)}` : "—"}
                  </span>
                </div>
                <div className="mt-2 flex items-center justify-between border-t border-[#E5EBEF] pt-4">
                  <span className="font-bold text-[#123B50]">Final Net INR</span>
                  <span className="text-2xl font-extrabold text-[#18A999] tabular-nums">
                    {quote.valid ? formatInr(quote.netInr) : "—"}
                  </span>
                </div>
              </Stack>
            </Stack>
          </Card>
        </div>
      </div>
    </div>
  );
}
