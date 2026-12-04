"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Search, ShieldAlert, ExternalLink, UserCheck, UserX } from "lucide-react";
import { GenericStatusBadge, RequestStatusBadge } from "@/components/ui/status-badge";
import { formatDateTime, formatInr, formatUsd } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import type { RequestStatus } from "@prisma/client";

interface CustomerRow {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  verificationStatus: string;
  accountStatus: string;
  restrictionsNote: string | null;
  createdAt: string;
  requestCount: number;
  kycRecords: Array<{
    id: string;
    documentType: string;
    documentNumberLast4: string;
    documentSignedUrl: string | null;
    status: string;
    submittedAt: string;
  }>;
  recentRequests: Array<{
    id: string;
    referenceCode: string;
    usdAmount: string;
    netInr: string;
    status: RequestStatus;
    createdAt: string;
  }>;
}

export function AdminCustomersClient({ customers }: { customers: CustomerRow[] }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [selected, setSelected] = useState<CustomerRow | null>(null);
  const [busy, setBusy] = useState(false);

  const filtered = customers.filter((c) => {
    const q = query.trim().toLowerCase();
    const matchesQ =
      !q ||
      c.name.toLowerCase().includes(q) ||
      c.email.toLowerCase().includes(q) ||
      (c.phone || "").includes(q);
    const matchesDate = !fromDate || new Date(c.createdAt) >= new Date(fromDate);
    return matchesQ && matchesDate;
  });

  async function updateCustomer(
    customerId: string,
    payload: Record<string, unknown>
  ) {
    setBusy(true);
    try {
      await fetch("/api/admin/customers", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ customerId, ...payload }),
      });
      setSelected(null);
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-[family-name:var(--font-jakarta)] text-2xl font-bold text-[#123B50]">
          Customer &amp; KYC Management
        </h1>
        <p className="text-sm text-[#718096]">
          Search customer accounts, review KYC submissions, and enforce account
          restrictions or suspensions.
        </p>
      </div>

      <Card>
        <CardContent className="flex flex-col gap-3 p-4 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#718096]" />
            <Input
              className="pl-9"
              placeholder="Search name, email, or phone..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <Input
            type="date"
            className="sm:w-48"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
          />
        </CardContent>
      </Card>

      <Card>
        <CardContent className="overflow-x-auto p-6">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#E5EBEF] text-xs uppercase text-[#718096]">
                <th className="py-3 pr-4">Customer</th>
                <th className="py-3 pr-4">Phone</th>
                <th className="py-3 pr-4">Verification</th>
                <th className="py-3 pr-4">Account Status</th>
                <th className="py-3 pr-4">Requests</th>
                <th className="py-3 pr-4">Registered</th>
                <th className="py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5EBEF]">
              {filtered.map((c) => (
                <tr key={c.id} className="hover:bg-[#F7F9FA]/70">
                  <td className="py-3.5 pr-4">
                    <p className="font-bold text-[#123B50]">{c.name}</p>
                    <p className="text-xs text-[#718096]">{c.email}</p>
                  </td>
                  <td className="py-3.5 pr-4 text-xs text-[#718096]">{c.phone || "—"}</td>
                  <td className="py-3.5 pr-4">
                    <GenericStatusBadge status={c.verificationStatus} />
                  </td>
                  <td className="py-3.5 pr-4">
                    <GenericStatusBadge status={c.accountStatus} />
                  </td>
                  <td className="py-3.5 pr-4 font-semibold tabular-nums">
                    {c.requestCount}
                  </td>
                  <td className="py-3.5 pr-4 text-xs text-[#718096]">
                    {formatDateTime(c.createdAt)}
                  </td>
                  <td className="py-3.5 text-right">
                    <Button size="sm" variant="outline" onClick={() => setSelected(c)}>
                      Inspect
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>

      {selected && (
        <Card className="border-[#123B50]">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>{selected.name}</CardTitle>
              <CardDescription>
                {selected.email} • {selected.phone || "No phone"}
              </CardDescription>
            </div>
            <Button variant="ghost" size="sm" onClick={() => setSelected(null)}>
              Close
            </Button>
          </CardHeader>
          <CardContent className="grid gap-6 md:grid-cols-2">
            <div className="space-y-4">
              <div className="flex flex-wrap gap-2">
                {selected.accountStatus !== "ACTIVE" ? (
                  <Button
                    size="sm"
                    variant="accent"
                    disabled={busy}
                    onClick={() =>
                      updateCustomer(selected.id, {
                        accountStatus: "ACTIVE",
                        restrictionsNote: null,
                      })
                    }
                  >
                    <UserCheck className="h-4 w-4" />
                    Reactivate Account
                  </Button>
                ) : (
                  <Button
                    size="sm"
                    variant="destructive"
                    disabled={busy}
                    onClick={() =>
                      updateCustomer(selected.id, {
                        accountStatus: "SUSPENDED",
                        restrictionsNote: "Suspended by compliance administration",
                      })
                    }
                  >
                    <UserX className="h-4 w-4" />
                    Suspend Account
                  </Button>
                )}
                <Button
                  size="sm"
                  variant="outline"
                  disabled={busy}
                  onClick={() =>
                    updateCustomer(selected.id, {
                      accountStatus: "RESTRICTED",
                      restrictionsNote: "Restricted pending enhanced KYC review",
                    })
                  }
                >
                  <ShieldAlert className="h-4 w-4 text-amber-600" />
                  Restrict Account
                </Button>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-bold uppercase text-[#718096]">
                  Restricted KYC Documents
                </p>
                {selected.kycRecords.length === 0 ? (
                  <p className="text-xs text-[#718096]">No KYC documents submitted.</p>
                ) : (
                  selected.kycRecords.map((k) => (
                    <div
                      key={k.id}
                      className="space-y-2 rounded-xl border border-[#E5EBEF] bg-[#F7F9FA] p-3 text-xs"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-[#123B50]">
                          {k.documentType} (••••{k.documentNumberLast4})
                        </span>
                        <GenericStatusBadge status={k.status} />
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {k.documentSignedUrl && (
                          <a
                            href={k.documentSignedUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 font-semibold text-[#18A999] hover:underline"
                          >
                            View Encrypted Document
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                        <Button
                          size="sm"
                          variant="accent"
                          disabled={busy}
                          onClick={() =>
                            updateCustomer(selected.id, {
                              verificationStatus: "KYC_VERIFIED",
                              kycRecordId: k.id,
                              kycReviewNote: "KYC verified by admin",
                            })
                          }
                        >
                          Approve KYC
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={busy}
                          onClick={() =>
                            updateCustomer(selected.id, {
                              verificationStatus: "KYC_REJECTED",
                              kycRecordId: k.id,
                              kycReviewNote: "Document unclear or mismatch",
                            })
                          }
                        >
                          Reject KYC
                        </Button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-bold uppercase text-[#718096]">
                Recent Transactions
              </p>
              {selected.recentRequests.length === 0 ? (
                <p className="text-xs text-[#718096]">No transactions yet.</p>
              ) : (
                selected.recentRequests.map((req) => (
                  <div
                    key={req.id}
                    className="flex items-center justify-between rounded-xl border border-[#E5EBEF] p-3 text-xs"
                  >
                    <div>
                      <p className="font-mono font-bold text-[#123B50]">
                        {req.referenceCode}
                      </p>
                      <p className="text-[#718096]">
                        {formatUsd(req.usdAmount)} → {formatInr(req.netInr)}
                      </p>
                    </div>
                    <RequestStatusBadge status={req.status} />
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

