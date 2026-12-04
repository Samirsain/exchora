"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Palette, ShieldCheck, KeyRound, Activity } from "lucide-react";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { GenericStatusBadge } from "@/components/ui/status-badge";
import { formatDateTime } from "@/lib/utils";

interface SettingsProps {
  settings: {
    siteName: string;
    tagline: string;
    supportEmail: string;
    supportPhone: string;
    supportHours: string;
    exchangeServiceEnabled: boolean;
    approvedPaymentProviders: string[];
    paymentInstructionsTemplate: string;
    requirePaymentProof: boolean;
    emailNotificationsEnabled: boolean;
    customerNotificationsEnabled: boolean;
    adminNotificationsEnabled: boolean;
    logoUrl: string;
    logoDarkUrl: string;
    logoLightUrl: string;
    faviconUrl: string;
  };
  twoFactorEnabled: boolean;
  adminSessions: Array<{
    id: string;
    ipAddress: string | null;
    userAgent: string | null;
    createdAt: string;
  }>;
  activityLogs: Array<{
    id: string;
    action: string;
    entityType: string;
    entityId: string;
    ipAddress: string | null;
    createdAt: string;
    admin: { name: string; email: string };
  }>;
  supportTickets: Array<{
    id: string;
    name: string;
    email: string;
    subject: string;
    message: string;
    status: string;
    createdAt: string;
  }>;
}

export function AdminSettingsClient({
  settings,
  twoFactorEnabled,
  adminSessions,
  activityLogs,
  supportTickets,
}: SettingsProps) {
  const router = useRouter();
  const [form, setForm] = useState({
    ...settings,
    providersText: settings.approvedPaymentProviders.join("\n"),
  });
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  // 2FA & Password
  const [qrUrl, setQrUrl] = useState<string | null>(null);
  const [totpCode, setTotpCode] = useState("");
  const [backupCodes, setBackupCodes] = useState<string[]>([]);
  const [currPass, setCurrPass] = useState("");
  const [newPass, setNewPass] = useState("");
  const [confirmPass, setConfirmPass] = useState("");

  async function saveSettings(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMsg(null);
    setErr(null);
    try {
      const providers = form.providersText
        .split(/\r?\n/)
        .map((s) => s.trim())
        .filter(Boolean);
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          siteName: form.siteName,
          tagline: form.tagline,
          supportEmail: form.supportEmail,
          supportPhone: form.supportPhone,
          supportHours: form.supportHours,
          exchangeServiceEnabled: form.exchangeServiceEnabled,
          approvedPaymentProviders: providers,
          paymentInstructionsTemplate: form.paymentInstructionsTemplate,
          requirePaymentProof: form.requirePaymentProof,
          emailNotificationsEnabled: form.emailNotificationsEnabled,
          customerNotificationsEnabled: form.customerNotificationsEnabled,
          adminNotificationsEnabled: form.adminNotificationsEnabled,
          logoUrl: form.logoUrl,
          logoDarkUrl: form.logoDarkUrl,
          logoLightUrl: form.logoLightUrl,
          faviconUrl: form.faviconUrl,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) setErr(json.error || "Failed to save settings.");
      else {
        setMsg("Platform settings updated across public website and dashboards.");
        router.refresh();
      }
    } finally {
      setSaving(false);
    }
  }

  async function uploadBrandSlot(
    slot: "logo" | "logo-dark" | "logo-light" | "favicon",
    file: File | undefined
  ) {
    if (!file) return;
    setErr(null);
    const fd = new FormData();
    fd.append("slot", slot);
    fd.append("file", file);
    const res = await fetch("/api/admin/branding", { method: "POST", body: fd });
    const json = await res.json();
    if (!res.ok || !json.ok) {
      setErr(json.error || "Branding upload failed.");
    } else {
      setMsg(`Updated ${slot} brand asset.`);
      router.refresh();
    }
  }

  async function setup2FA() {
    const res = await fetch("/api/auth/2fa", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "setup" }),
    });
    const json = await res.json();
    if (json.ok) setQrUrl(json.data.qrDataUrl);
  }

  async function enable2FA(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/auth/2fa", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "enable", code: totpCode }),
    });
    const json = await res.json();
    if (!res.ok || !json.ok) setErr(json.error || "Invalid code.");
    else {
      setBackupCodes(json.data.backupCodes || []);
      setQrUrl(null);
      setTotpCode("");
      setMsg("Admin 2FA enabled.");
      router.refresh();
    }
  }

  async function updateAdminPassword(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/profile", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "change_password",
        currentPassword: currPass,
        newPassword: newPass,
        confirmPassword: confirmPass,
      }),
    });
    const json = await res.json();
    if (!res.ok || !json.ok) setErr(json.error || "Password update failed.");
    else {
      setMsg("Admin password updated.");
      setCurrPass("");
      setNewPass("");
      setConfirmPass("");
    }
  }

  async function revokeAdminSession(sessionId: string) {
    await fetch("/api/admin/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "revoke_admin_session", sessionId }),
    });
    router.refresh();
  }

  async function disable2FA(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    const res = await fetch("/api/auth/2fa", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "disable", code: totpCode }),
    });
    const json = await res.json();
    if (!res.ok || !json.ok) setErr(json.error || "Invalid 2FA code.");
    else {
      setTotpCode("");
      setMsg("Admin 2FA disabled.");
      router.refresh();
    }
  }

  async function updateTicketStatus(ticketId: string, status: "IN_PROGRESS" | "RESOLVED") {
    await fetch("/api/admin/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "reply_ticket", ticketId, status }),
    });
    router.refresh();
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-[family-name:var(--font-jakarta)] text-2xl font-bold text-[#123B50]">
          Platform Settings, Branding &amp; Security
        </h1>
        <p className="text-sm text-[#718096]">
          Control general site info, payment rails, notifications, brand assets, and
          administrator security logs.
        </p>
      </div>

      {msg && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
          <CheckCircle2 className="h-4 w-4" /> {msg}
        </div>
      )}
      {err && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {err}
        </div>
      )}

      {/* General, Payment, Exchange & Notification Settings */}
      <form onSubmit={saveSettings} className="space-y-6">
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>General &amp; Support Settings</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="space-y-1">
                <Label>Website Name</Label>
                <Input
                  value={form.siteName}
                  onChange={(e) => setForm({ ...form, siteName: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <Label>Tagline</Label>
                <Input
                  value={form.tagline}
                  onChange={(e) => setForm({ ...form, tagline: e.target.value })}
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label>Support Email</Label>
                  <Input
                    value={form.supportEmail}
                    onChange={(e) => setForm({ ...form, supportEmail: e.target.value })}
                  />
                </div>
                <div className="space-y-1">
                  <Label>Contact Number</Label>
                  <Input
                    value={form.supportPhone}
                    onChange={(e) => setForm({ ...form, supportPhone: e.target.value })}
                  />
                </div>
              </div>
              <div className="space-y-1">
                <Label>Support Hours</Label>
                <Input
                  value={form.supportHours}
                  onChange={(e) => setForm({ ...form, supportHours: e.target.value })}
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Payment, Exchange &amp; Notification Controls</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="space-y-1">
                <Label>Approved Payment Providers (one per line)</Label>
                <Textarea
                  value={form.providersText}
                  onChange={(e) => setForm({ ...form, providersText: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <Label>Default Payment Instructions</Label>
                <Textarea
                  value={form.paymentInstructionsTemplate}
                  onChange={(e) =>
                    setForm({ ...form, paymentInstructionsTemplate: e.target.value })
                  }
                />
              </div>
              <div className="grid gap-2 pt-1 text-xs">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    className="h-4 w-4 accent-[#18A999]"
                    checked={form.exchangeServiceEnabled}
                    onChange={(e) =>
                      setForm({ ...form, exchangeServiceEnabled: e.target.checked })
                    }
                  />
                  <span>Exchange service enabled globally</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    className="h-4 w-4 accent-[#18A999]"
                    checked={form.requirePaymentProof}
                    onChange={(e) =>
                      setForm({ ...form, requirePaymentProof: e.target.checked })
                    }
                  />
                  <span>Require payment confirmation proof upload</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    className="h-4 w-4 accent-[#18A999]"
                    checked={form.emailNotificationsEnabled}
                    onChange={(e) =>
                      setForm({ ...form, emailNotificationsEnabled: e.target.checked })
                    }
                  />
                  <span>Enable SMTP email notifications</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    className="h-4 w-4 accent-[#18A999]"
                    checked={form.customerNotificationsEnabled}
                    onChange={(e) =>
                      setForm({ ...form, customerNotificationsEnabled: e.target.checked })
                    }
                  />
                  <span>Enable customer notifications</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    className="h-4 w-4 accent-[#18A999]"
                    checked={form.adminNotificationsEnabled}
                    onChange={(e) =>
                      setForm({ ...form, adminNotificationsEnabled: e.target.checked })
                    }
                  />
                  <span>Enable admin operational alerts</span>
                </label>
              </div>
            </CardContent>
          </Card>
        </div>

        <Button type="submit" variant="accent" size="lg" disabled={saving}>
          {saving ? "Saving Settings..." : "Save Platform Settings"}
        </Button>
      </form>

      {/* Branding Management (PRD 18.6) */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Palette className="h-5 w-5 text-[#18A999]" />
            Brand Identity &amp; Logo Assets
          </CardTitle>
          <CardDescription>
            Preview and replace centralized SVG/PNG brand assets used across the public
            site, customer workspace, and admin console.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-3 rounded-xl border border-[#E5EBEF] bg-white p-4">
            <p className="text-xs font-bold uppercase text-[#718096]">Primary Logo</p>
            <div className="flex h-16 items-center justify-center rounded-lg bg-[#F7F9FA] p-2">
              <BrandLogo variant="primary" size="sm" />
            </div>
            <Input
              type="file"
              accept=".svg,.png,.jpg,.webp"
              onChange={(e) => uploadBrandSlot("logo", e.target.files?.[0])}
            />
          </div>

          <div className="space-y-3 rounded-xl border border-[#E5EBEF] bg-white p-4">
            <p className="text-xs font-bold uppercase text-[#718096]">Dark Ink Variant</p>
            <div className="flex h-16 items-center justify-center rounded-lg bg-[#F7F9FA] p-2">
              <BrandLogo variant="dark" size="sm" />
            </div>
            <Input
              type="file"
              accept=".svg,.png,.jpg,.webp"
              onChange={(e) => uploadBrandSlot("logo-dark", e.target.files?.[0])}
            />
          </div>

          <div className="space-y-3 rounded-xl border border-[#E5EBEF] bg-white p-4">
            <p className="text-xs font-bold uppercase text-[#718096]">Light Variant (Dark BG)</p>
            <div className="flex h-16 items-center justify-center rounded-lg bg-[#123B50] p-2">
              <BrandLogo variant="light" size="sm" />
            </div>
            <Input
              type="file"
              accept=".svg,.png,.jpg,.webp"
              onChange={(e) => uploadBrandSlot("logo-light", e.target.files?.[0])}
            />
          </div>

          <div className="space-y-3 rounded-xl border border-[#E5EBEF] bg-white p-4">
            <p className="text-xs font-bold uppercase text-[#718096]">Browser Favicon</p>
            <div className="flex h-16 items-center justify-center rounded-lg bg-[#F7F9FA] p-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={form.faviconUrl} alt="Favicon" className="h-10 w-10 rounded-lg" />
            </div>
            <Input
              type="file"
              accept=".svg,.png,.ico"
              onChange={(e) => uploadBrandSlot("favicon", e.target.files?.[0])}
            />
          </div>
        </CardContent>
      </Card>

      {/* Admin Security & 2FA */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-[#18A999]" />
              Administrator Security &amp; 2FA
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-[#123B50]">
                Two-Factor Authentication (TOTP)
              </span>
              <GenericStatusBadge status={twoFactorEnabled ? "ACTIVE" : "INACTIVE"} />
            </div>
            {!twoFactorEnabled && !qrUrl && (
              <Button type="button" size="sm" variant="outline" onClick={setup2FA}>
                Enroll Admin 2FA
              </Button>
            )}
            {twoFactorEnabled && (
              <form onSubmit={disable2FA} className="flex gap-2">
                <Input
                  required
                  placeholder="Enter 6-digit code to disable 2FA"
                  value={totpCode}
                  onChange={(e) => setTotpCode(e.target.value)}
                />
                <Button type="submit" size="sm" variant="outline">Disable 2FA</Button>
              </form>
            )}
            {qrUrl && (
              <form onSubmit={enable2FA} className="space-y-3 rounded-xl border border-[#E5EBEF] bg-[#F7F9FA] p-4">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={qrUrl} alt="Admin 2FA QR" className="h-40 w-40 rounded-lg" />
                <Input
                  required
                  placeholder="Enter 6-digit authenticator code"
                  value={totpCode}
                  onChange={(e) => setTotpCode(e.target.value)}
                />
                <Button type="submit" size="sm" variant="accent">Confirm &amp; Activate 2FA</Button>
              </form>
            )}
            {backupCodes.length > 0 && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs">
                <p className="font-bold text-amber-900">Backup Codes:</p>
                <p className="mt-1 font-mono text-amber-800">{backupCodes.join(" • ")}</p>
              </div>
            )}

            <form onSubmit={updateAdminPassword} className="space-y-2.5 border-t border-[#E5EBEF] pt-4">
              <Label className="flex items-center gap-1.5">
                <KeyRound className="h-3.5 w-3.5" /> Update Admin Password
              </Label>
              <Input
                type="password"
                required
                placeholder="Current password"
                value={currPass}
                onChange={(e) => setCurrPass(e.target.value)}
              />
              <Input
                type="password"
                required
                placeholder="New password"
                value={newPass}
                onChange={(e) => setNewPass(e.target.value)}
              />
              <Input
                type="password"
                required
                placeholder="Confirm new password"
                value={confirmPass}
                onChange={(e) => setConfirmPass(e.target.value)}
              />
              <Button type="submit" size="sm">Change Admin Password</Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Active Admin Sessions &amp; Support Inbox</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>Active Admin Sessions</Label>
              {adminSessions.map((s) => (
                <div
                  key={s.id}
                  className="flex items-center justify-between rounded-lg border border-[#E5EBEF] p-2.5 text-xs"
                >
                  <div>
                    <p className="font-semibold text-[#123B50]">{s.ipAddress || "127.0.0.1"}</p>
                    <p className="text-[#718096]">{formatDateTime(s.createdAt)}</p>
                  </div>
                  <Button size="sm" variant="ghost" onClick={() => revokeAdminSession(s.id)}>
                    Revoke
                  </Button>
                </div>
              ))}
            </div>

            <div className="space-y-2 border-t border-[#E5EBEF] pt-4">
              <Label>Recent Support Tickets ({supportTickets.length})</Label>
              {supportTickets.slice(0, 4).map((t) => (
                <div
                  key={t.id}
                  className="rounded-lg border border-[#E5EBEF] bg-[#F7F9FA] p-3 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[#123B50]">{t.subject}</span>
                    <GenericStatusBadge status={t.status} />
                  </div>
                  <p className="mt-1 text-[#718096]">
                    {t.name} ({t.email}): {t.message}
                  </p>
                  {t.status !== "RESOLVED" && (
                    <div className="mt-2 flex gap-2">
                      {t.status === "OPEN" && (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => updateTicketStatus(t.id, "IN_PROGRESS")}
                        >
                          Mark In Progress
                        </Button>
                      )}
                      <Button
                        type="button"
                        size="sm"
                        variant="accent"
                        onClick={() => updateTicketStatus(t.id, "RESOLVED")}
                      >
                        Resolve
                      </Button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Immutable Audit Trail */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Activity className="h-5 w-5 text-[#18A999]" />
            Admin Activity Audit Logs
          </CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#E5EBEF] uppercase text-[#718096]">
                <th className="py-2.5 pr-4">Timestamp</th>
                <th className="py-2.5 pr-4">Administrator</th>
                <th className="py-2.5 pr-4">Action</th>
                <th className="py-2.5 pr-4">Entity</th>
                <th className="py-2.5">IP</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5EBEF]">
              {activityLogs.map((log) => (
                <tr key={log.id}>
                  <td className="py-2.5 pr-4 text-[#718096]">
                    {formatDateTime(log.createdAt)}
                  </td>
                  <td className="py-2.5 pr-4 font-semibold text-[#123B50]">
                    {log.admin.name}
                  </td>
                  <td className="py-2.5 pr-4 font-mono">{log.action}</td>
                  <td className="py-2.5 pr-4 text-[#718096]">
                    {log.entityType} ({log.entityId.slice(0, 10)})
                  </td>
                  <td className="py-2.5 text-[#718096]">{log.ipAddress || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}

