"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Download, Search, RotateCcw } from "lucide-react";
import { RequestStatusBadge, GenericStatusBadge } from "@/components/ui/status-badge";
import { REQUEST_STATUS_LABELS, ALLOWED_ADMIN_TRANSITIONS } from "@/lib/auth/permissions";
import { formatDateTime, formatInr, formatUsd } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { RequestStatus } from "@prisma/client";

export interface AdminRequestRow {
  id: string;
  referenceCode: string;
  usdAmount: string;
  exchangeRate: string;
  grossInr: string;
  serviceFee: string;
  netInr: string;
  status: RequestStatus;
  paymentStatus: string;
  payoutStatus: string;
  adminNoteVisible: string | null;
  internalNote: string | null;
  createdAt: string;
  user: { name: string; email: string };
}

export function AdminRequestsClient({
  requests,
}: {
  requests: AdminRequestRow[];
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [selected, setSelected] = useState<AdminRequestRow | null>(null);
  const [nextStatus, setNextStatus] = useState<RequestStatus>("UNDER_VERIFICATION");
  const [visibleNote, setVisibleNote] = useState("");
  const [internalNote, setInternalNote] = useState("");
  const [refundReason, setRefundReason] = useState("");
  const [refundRef, setRefundRef] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const filtered = requests.filter((r) => {
    const matchStatus = statusFilter === "ALL" || r.status === statusFilter;
    const q = query.trim().toLowerCase();
    const matchSearch =
      !q ||
      r.referenceCode.toLowerCase().includes(q) ||
      r.user.name.toLowerCase().includes(q) ||
      r.user.email.toLowerCase().includes(q);
    return matchStatus && matchSearch;
  });

  function openEditor(row: AdminRequestRow) {
    setSelected(row);
    const allowed = ALLOWED_ADMIN_TRANSITIONS[row.status];
    setNextStatus(allowed[0] || row.status);
    setVisibleNote(row.adminNoteVisible || "");
    setInternalNote(row.internalNote || "");
    setError(null);
  }

  async function saveUpdate(e: React.FormEvent) {
    e.preventDefault();
    if (!selected) return;
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/requests", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          requestId: selected.id,
          status: nextStatus,
          adminNoteVisible: visibleNote,
          internalNote,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setError(json.error || "Update failed.");
      } else {
        setSelected(null);
        router.refresh();
      }
    } finally {
      setSaving(false);
    }
  }

  async function initiateRefund(e: React.FormEvent) {
    e.preventDefault();
    if (!selected) return;
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/refunds", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          exchangeRequestId: selected.id,
          reason: refundReason,
          amountUsd: Number(selected.usdAmount),
          refundReference: refundRef || undefined,
          status: refundRef ? "COMPLETED" : "INITIATED",
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setError(json.error || "Refund initiation failed.");
      } else {
        setSelected(null);
        setRefundReason("");
        setRefundRef("");
        router.refresh();
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-[family-name:var(--font-jakarta)] text-2xl font-bold text-[#123B50]">
          Exchange Requests Queue
        </h1>
        <p className="text-sm text-[#718096]">
          Review locked-rate submissions, manage statuses, record notes, and handle refunds.
        </p>
      </div>

      <Card>
        <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#718096]" />
            <Input
              className="pl-9"
              placeholder="Search Request ID, customer name, or email..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="flex h-10 rounded-lg border border-[#E5EBEF] bg-white px-3 text-sm"
          >
            <option value="ALL">All Statuses</option>
            {Object.entries(REQUEST_STATUS_LABELS).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-4 sm:p-6">
          <div className="space-y-3 md:hidden">
            {filtered.map((r) => (
              <div
                key={r.id}
                className="rounded-xl border border-[#E5EBEF] bg-[#F7F9FA] p-4 space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-bold text-[#123B50]">
                    {r.referenceCode}
                  </span>
                  <RequestStatusBadge status={r.status} />
                </div>
                <div>
                  <p className="font-semibold text-sm text-[#123B50]">{r.user.name}</p>
                  <p className="text-xs text-[#718096]">{r.user.email}</p>
                </div>
                <div className="flex items-baseline justify-between gap-2 tabular-nums">
                  <span className="text-sm font-semibold">{formatUsd(r.usdAmount)}</span>
                  <span className="text-base font-extrabold text-[#123B50]">
                    {formatInr(r.netInr)}
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  <GenericStatusBadge status={r.paymentStatus} />
                  <GenericStatusBadge status={r.payoutStatus} />
                </div>
                <div className="flex gap-2 pt-1">
                  <Button size="sm" variant="outline" className="flex-1" onClick={() => openEditor(r)}>
                    Manage Request
                  </Button>
                  <Button asChild size="sm" variant="ghost">
                    <a
                      href={`/api/requests/${r.id}/receipt`}
                      target="_blank"
                      rel="noreferrer"
                      title="Download Receipt"
                    >
                      <Download className="h-4 w-4" />
                    </a>
                  </Button>
                </div>
              </div>
            ))}
          </div>

          <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[#E5EBEF] text-xs uppercase text-[#718096]">
                  <th className="py-3 pr-4">Request ID</th>
                  <th className="py-3 pr-4">Customer</th>
                  <th className="py-3 pr-4">USD</th>
                  <th className="py-3 pr-4">Rate</th>
                  <th className="py-3 pr-4">Gross INR</th>
                  <th className="py-3 pr-4">Fee</th>
                  <th className="py-3 pr-4">Final Payout</th>
                  <th className="py-3 pr-4">Status</th>
                  <th className="py-3 pr-4">Payment</th>
                  <th className="py-3 pr-4">Payout</th>
                  <th className="py-3 pr-4">Date</th>
                  <th className="py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5EBEF]">
                {filtered.map((r) => (
                  <tr key={r.id} className="hover:bg-[#F7F9FA]/70">
                    <td className="py-3.5 pr-4 font-mono text-xs font-bold text-[#123B50]">
                      {r.referenceCode}
                    </td>
                    <td className="py-3.5 pr-4">
                      <p className="font-semibold text-[#123B50]">{r.user.name}</p>
                      <p className="text-xs text-[#718096]">{r.user.email}</p>
                    </td>
                    <td className="py-3.5 pr-4 font-semibold tabular-nums">
                      {formatUsd(r.usdAmount)}
                    </td>
                    <td className="py-3.5 pr-4 tabular-nums">
                      ₹{Number(r.exchangeRate).toFixed(4)}
                    </td>
                    <td className="py-3.5 pr-4 tabular-nums">{formatInr(r.grossInr)}</td>
                    <td className="py-3.5 pr-4 tabular-nums">{formatInr(r.serviceFee)}</td>
                    <td className="py-3.5 pr-4 font-bold text-[#123B50] tabular-nums">
                      {formatInr(r.netInr)}
                    </td>
                    <td className="py-3.5 pr-4">
                      <RequestStatusBadge status={r.status} />
                    </td>
                    <td className="py-3.5 pr-4">
                      <GenericStatusBadge status={r.paymentStatus} />
                    </td>
                    <td className="py-3.5 pr-4">
                      <GenericStatusBadge status={r.payoutStatus} />
                    </td>
                    <td className="py-3.5 pr-4 text-xs text-[#718096]">
                      {formatDateTime(r.createdAt)}
                    </td>
                    <td className="py-3.5 text-right">
                      <div className="flex justify-end gap-2">
                        <Button size="sm" variant="outline" onClick={() => openEditor(r)}>
                          Manage
                        </Button>
                        <Button asChild size="sm" variant="ghost">
                          <a
                            href={`/api/requests/${r.id}/receipt`}
                            target="_blank"
                            rel="noreferrer"
                            title="Download Receipt"
                          >
                            <Download className="h-4 w-4" />
                          </a>
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {selected && (
        <Card className="border-[#123B50]">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Manage {selected.referenceCode}</CardTitle>
              <CardDescription>
                {selected.user.name} • {formatUsd(selected.usdAmount)} @ ₹
                {Number(selected.exchangeRate).toFixed(4)} → {formatInr(selected.netInr)}
              </CardDescription>
            </div>
            <Button variant="ghost" size="sm" onClick={() => setSelected(null)}>
              Close
            </Button>
          </CardHeader>
          <CardContent className="grid gap-6 md:grid-cols-2">
            <form onSubmit={saveUpdate} className="space-y-3">
              <div className="space-y-1">
                <Label>Next Lifecycle Status</Label>
                <select
                  value={nextStatus}
                  onChange={(e) => setNextStatus(e.target.value as RequestStatus)}
                  className="flex h-10 w-full rounded-lg border border-[#E5EBEF] bg-white px-3 text-sm"
                >
                  <option value={selected.status}>
                    {REQUEST_STATUS_LABELS[selected.status]} (Keep Current)
                  </option>
                  {ALLOWED_ADMIN_TRANSITIONS[selected.status].map((s) => (
                    <option key={s} value={s}>
                      {REQUEST_STATUS_LABELS[s]}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <Label>Customer-Visible Note</Label>
                <Textarea
                  value={visibleNote}
                  onChange={(e) => setVisibleNote(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label>Internal Compliance Note (Hidden from customer)</Label>
                <Textarea
                  value={internalNote}
                  onChange={(e) => setInternalNote(e.target.value)}
                />
              </div>
              {error && <p className="text-xs text-red-600">{error}</p>}
              <Button type="submit" variant="accent" disabled={saving}>
                {saving ? "Saving..." : "Save Status & Notes"}
              </Button>
            </form>

            <form
              onSubmit={initiateRefund}
              className="space-y-3 rounded-xl border border-[#E5EBEF] bg-[#F7F9FA] p-4"
            >
              <p className="flex items-center gap-2 text-sm font-bold text-[#123B50]">
                <RotateCcw className="h-4 w-4 text-amber-600" />
                Refund Workflow
              </p>
              <div className="space-y-1">
                <Label>Refund Reason</Label>
                <Input
                  required
                  value={refundReason}
                  onChange={(e) => setRefundReason(e.target.value)}
                  placeholder="Reason for refunding USD payment"
                />
              </div>
              <div className="space-y-1">
                <Label>Refund Settlement Reference (Leave blank if pending)</Label>
                <Input
                  value={refundRef}
                  onChange={(e) => setRefundRef(e.target.value)}
                  placeholder="REF-USD-..."
                />
              </div>
              <Button type="submit" variant="outline" disabled={saving}>
                {refundRef ? "Mark Refunded" : "Initiate Refund Pending"}
              </Button>
            </form>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

