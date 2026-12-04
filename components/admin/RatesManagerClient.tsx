"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Coins, Power, Eye, Clock, CheckCircle2 } from "lucide-react";
import { calculateExchangeQuote } from "@/lib/exchange/calculator";
import { formatDateTime, formatInr, formatUsd } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";

interface RateRow {
  id: string;
  fromCurrency: string;
  toCurrency: string;
  rate: string;
  feeType: "FIXED" | "PERCENTAGE";
  feeValue: string;
  minAmount: string;
  maxAmount: string;
  isActive: boolean;
  isServiceEnabled: boolean;
  effectiveFrom: string;
  expiresAt: string | null;
  internalNote: string | null;
  createdBy: { name: string; email: string } | null;
  createdAt: string;
}

export function RatesManagerClient({
  rates,
  exchangeServiceEnabled,
}: {
  rates: RateRow[];
  exchangeServiceEnabled: boolean;
}) {
  const router = useRouter();
  const currentActive = rates.find((r) => r.isActive && new Date(r.effectiveFrom) <= new Date());

  const [rate, setRate] = useState(currentActive ? Number(currentActive.rate).toFixed(2) : "86.50");
  const [feeType, setFeeType] = useState<"FIXED" | "PERCENTAGE">(
    currentActive?.feeType || "FIXED"
  );
  const [feeValue, setFeeValue] = useState(
    currentActive ? Number(currentActive.feeValue).toFixed(2) : "100.00"
  );
  const [minAmount, setMinAmount] = useState(
    currentActive ? Number(currentActive.minAmount).toFixed(2) : "50.00"
  );
  const [maxAmount, setMaxAmount] = useState(
    currentActive ? Number(currentActive.maxAmount).toFixed(2) : "25000.00"
  );
  const [effectiveFrom, setEffectiveFrom] = useState("");
  const [expiresAt, setExpiresAt] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [serviceEnabled, setServiceEnabled] = useState(exchangeServiceEnabled);
  const [internalNote, setInternalNote] = useState("");
  const [previewUsd, setPreviewUsd] = useState("100");
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const previewQuote = useMemo(() => {
    return calculateExchangeQuote(previewUsd, {
      rate: rate || 0,
      feeType,
      feeValue: feeValue || 0,
      minAmount: minAmount || 0,
      maxAmount: maxAmount || 0,
      isActive: true,
      isServiceEnabled: serviceEnabled,
    });
  }, [previewUsd, rate, feeType, feeValue, minAmount, maxAmount, serviceEnabled]);

  async function publishRate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMsg(null);
    setErr(null);
    try {
      const payload = {
        rate: Number(rate),
        feeType,
        feeValue: Number(feeValue),
        minAmount: Number(minAmount),
        maxAmount: Number(maxAmount),
        effectiveFrom: effectiveFrom ? new Date(effectiveFrom).toISOString() : undefined,
        expiresAt: expiresAt ? new Date(expiresAt).toISOString() : null,
        isActive,
        isServiceEnabled: serviceEnabled,
        internalNote,
      };
      const res = await fetch("/api/admin/rates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setErr(json.error || "Failed to publish exchange rate.");
      } else {
        setMsg("Exchange rate published. New customer quotes will use this rate immediately.");
        setInternalNote("");
        router.refresh();
      }
    } finally {
      setSaving(false);
    }
  }

  async function toggleGlobalService() {
    const nextVal = !serviceEnabled;
    setServiceEnabled(nextVal);
    await fetch("/api/admin/rates", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ exchangeServiceEnabled: nextVal }),
    });
    router.refresh();
  }

  async function toggleRateRow(id: string, nextActive: boolean) {
    await fetch("/api/admin/rates", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, isActive: nextActive }),
    });
    router.refresh();
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-[family-name:var(--font-jakarta)] text-2xl font-bold text-[#123B50]">
            USD / INR Exchange Rate Management
          </h1>
          <p className="text-sm text-[#718096]">
            Publish live rates, schedule future rates, and manage fees. Historical requests
            always preserve their locked rate.
          </p>
        </div>

        <Button
          type="button"
          variant={serviceEnabled ? "outline" : "accent"}
          onClick={toggleGlobalService}
        >
          <Power className="h-4 w-4" />
          {serviceEnabled ? "Pause Exchange Service" : "Resume Exchange Service"}
        </Button>
      </div>

      {msg && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          {msg}
        </div>
      )}
      {err && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {err}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Coins className="h-5 w-5 text-[#18A999]" />
              Configure &amp; Publish Exchange Rate
            </CardTitle>
            <CardDescription>
              Corridor: USD → INR • Leave Effective From blank for immediate activation.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={publishRate} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="space-y-1.5">
                  <Label htmlFor="r-rate">1 USD = ₹ (INR)</Label>
                  <Input
                    id="r-rate"
                    type="number"
                    step="0.0001"
                    required
                    value={rate}
                    onChange={(e) => setRate(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="r-feetype">Service Fee Type</Label>
                  <select
                    id="r-feetype"
                    value={feeType}
                    onChange={(e) => setFeeType(e.target.value as "FIXED" | "PERCENTAGE")}
                    className="flex h-10 w-full rounded-lg border border-[#E5EBEF] bg-white px-3 text-sm"
                  >
                    <option value="FIXED">Fixed (INR)</option>
                    <option value="PERCENTAGE">Percentage (%)</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="r-feeval">
                    Fee Value ({feeType === "FIXED" ? "INR" : "%"})
                  </Label>
                  <Input
                    id="r-feeval"
                    type="number"
                    step="0.01"
                    required
                    value={feeValue}
                    onChange={(e) => setFeeValue(e.target.value)}
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="r-min">Minimum USD Amount</Label>
                  <Input
                    id="r-min"
                    type="number"
                    step="0.01"
                    required
                    value={minAmount}
                    onChange={(e) => setMinAmount(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="r-max">Maximum USD Amount</Label>
                  <Input
                    id="r-max"
                    type="number"
                    step="0.01"
                    required
                    value={maxAmount}
                    onChange={(e) => setMaxAmount(e.target.value)}
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="r-eff">Effective From (Optional Schedule)</Label>
                  <Input
                    id="r-eff"
                    type="datetime-local"
                    value={effectiveFrom}
                    onChange={(e) => setEffectiveFrom(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="r-exp">Expiry (Optional)</Label>
                  <Input
                    id="r-exp"
                    type="datetime-local"
                    value={expiresAt}
                    onChange={(e) => setExpiresAt(e.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="r-note">Internal Audit Note</Label>
                <Textarea
                  id="r-note"
                  value={internalNote}
                  onChange={(e) => setInternalNote(e.target.value)}
                  placeholder="Reason for rate update (e.g. RBI benchmark adjustment)..."
                />
              </div>

              <label className="flex items-center gap-2 text-sm text-[#172B3A] cursor-pointer">
                <input
                  type="checkbox"
                  className="h-4 w-4 accent-[#18A999]"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                />
                <span>Set as Active Rate upon effective timestamp</span>
              </label>

              <Button type="submit" variant="accent" size="lg" disabled={saving}>
                {saving ? "Publishing..." : "Publish Exchange Rate"}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Live Pre-Publish Simulator */}
        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Eye className="h-4 w-4 text-[#18A999]" />
              Pre-Publish Customer Preview
            </CardTitle>
            <CardDescription>
              Test how the customer calculator will compute payouts before saving.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="sim-usd">Test USD Amount</Label>
              <Input
                id="sim-usd"
                type="number"
                value={previewUsd}
                onChange={(e) => setPreviewUsd(e.target.value)}
              />
            </div>

            <div className="space-y-2.5 rounded-xl border border-[#E5EBEF] bg-[#F7F9FA] p-4 text-sm">
              <div className="flex justify-between">
                <span className="text-[#718096]">Rate</span>
                <span className="font-bold text-[#123B50] tabular-nums">
                  1 USD = ₹{Number(rate || 0).toFixed(4)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#718096]">Gross INR</span>
                <span className="font-semibold tabular-nums">
                  {previewQuote.valid ? formatInr(previewQuote.grossInr) : "—"}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#718096]">Service Fee</span>
                <span className="font-semibold tabular-nums">
                  {previewQuote.valid ? `- ${formatInr(previewQuote.serviceFee)}` : "—"}
                </span>
              </div>
              <div className="flex justify-between border-t border-[#E5EBEF] pt-2.5">
                <span className="font-bold text-[#123B50]">Net INR Receivable</span>
                <span className="text-lg font-extrabold text-[#18A999] tabular-nums">
                  {previewQuote.valid ? formatInr(previewQuote.netInr) : "Invalid"}
                </span>
              </div>
            </div>
            {!previewQuote.valid && (
              <p className="text-xs text-amber-700">{previewQuote.message}</p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Rate History */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock className="h-5 w-5 text-[#18A999]" />
            Exchange Rate Audit History
          </CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#E5EBEF] text-xs uppercase text-[#718096]">
                <th className="py-3 pr-4">Rate</th>
                <th className="py-3 pr-4">Fee</th>
                <th className="py-3 pr-4">Limits</th>
                <th className="py-3 pr-4">Status</th>
                <th className="py-3 pr-4">Effective From</th>
                <th className="py-3 pr-4">Updated By</th>
                <th className="py-3 pr-4">Note</th>
                <th className="py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5EBEF]">
              {rates.map((r) => (
                <tr key={r.id}>
                  <td className="py-3.5 pr-4 font-bold text-[#123B50] tabular-nums">
                    ₹{Number(r.rate).toFixed(4)}
                  </td>
                  <td className="py-3.5 pr-4 tabular-nums">
                    {r.feeType === "PERCENTAGE"
                      ? `${Number(r.feeValue).toFixed(2)}%`
                      : formatInr(r.feeValue)}
                  </td>
                  <td className="py-3.5 pr-4 text-xs text-[#718096] tabular-nums">
                    {formatUsd(r.minAmount)} – {formatUsd(r.maxAmount)}
                  </td>
                  <td className="py-3.5 pr-4">
                    <Badge variant={r.isActive ? "emerald" : "slate"}>
                      {r.isActive ? "Active" : "Inactive"}
                    </Badge>
                  </td>
                  <td className="py-3.5 pr-4 text-xs text-[#718096]">
                    {formatDateTime(r.effectiveFrom)}
                  </td>
                  <td className="py-3.5 pr-4 text-xs">
                    {r.createdBy?.name || "System"}
                  </td>
                  <td className="py-3.5 pr-4 text-xs text-[#718096]">
                    {r.internalNote || "—"}
                  </td>
                  <td className="py-3.5 text-right">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => toggleRateRow(r.id, !r.isActive)}
                    >
                      {r.isActive ? "Deactivate" : "Activate"}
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

