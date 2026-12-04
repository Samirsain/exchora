"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Palette, ShieldCheck, KeyRound, Activity } from "lucide-react";
import { Card } from "@astryxdesign/core/Card";
import { Stack, HStack } from "@astryxdesign/core/Stack";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { TextArea } from "@astryxdesign/core/TextArea";
import { Switch } from "@astryxdesign/core/Switch";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { Badge } from "@astryxdesign/core/Badge";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { Input } from "@/components/ui/input";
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
        <Heading level={1}>Platform Settings, Branding &amp; Security</Heading>
        <Text color="secondary">
          Control general site info, payment rails, notifications, brand assets, and
          administrator security logs.
        </Text>
      </div>

      {msg && <Banner status="success" title={msg} />}
      {err && <Banner status="error" title={err} />}

      {/* General, Payment, Exchange & Notification Settings */}
      <form onSubmit={saveSettings} className="space-y-6">
        <div className="grid gap-6 lg:grid-cols-2">
          <Card padding={6} elevation="low">
            <Stack gap={4}>
              <Heading level={2}>General &amp; Support Settings</Heading>
              <TextInput
                label="Website Name"
                size="lg"
                value={form.siteName}
                onChange={(val) => setForm({ ...form, siteName: val })}
              />
              <TextInput
                label="Tagline"
                size="lg"
                value={form.tagline}
                onChange={(val) => setForm({ ...form, tagline: val })}
              />
              <div className="grid gap-3 sm:grid-cols-2">
                <TextInput
                  label="Support Email"
                  type="email"
                  size="lg"
                  value={form.supportEmail}
                  onChange={(val) => setForm({ ...form, supportEmail: val })}
                />
                <TextInput
                  label="Contact Number"
                  type="tel"
                  size="lg"
                  value={form.supportPhone}
                  onChange={(val) => setForm({ ...form, supportPhone: val })}
                />
              </div>
              <TextInput
                label="Support Hours"
                size="lg"
                value={form.supportHours}
                onChange={(val) => setForm({ ...form, supportHours: val })}
              />
            </Stack>
          </Card>

          <Card padding={6} elevation="low">
            <Stack gap={4}>
              <Heading level={2}>Payment, Exchange &amp; Notification Controls</Heading>
              <TextArea
                label="Approved Payment Providers (one per line)"
                rows={3}
                value={form.providersText}
                onChange={(val) => setForm({ ...form, providersText: val })}
              />
              <TextArea
                label="Default Payment Instructions"
                rows={3}
                value={form.paymentInstructionsTemplate}
                onChange={(val) => setForm({ ...form, paymentInstructionsTemplate: val })}
              />

              <Stack gap={3}>
                <Switch
                  label="Exchange service enabled globally"
                  description="Allow customers to submit new USD-to-INR exchange requests."
                  labelPosition="start"
                  labelSpacing="spread"
                  width="100%"
                  value={form.exchangeServiceEnabled}
                  onChange={(checked) => setForm({ ...form, exchangeServiceEnabled: checked })}
                />
                <Switch
                  label="Require payment confirmation proof upload"
                  labelPosition="start"
                  labelSpacing="spread"
                  width="100%"
                  value={form.requirePaymentProof}
                  onChange={(checked) => setForm({ ...form, requirePaymentProof: checked })}
                />
                <Switch
                  label="Enable SMTP email notifications"
                  labelPosition="start"
                  labelSpacing="spread"
                  width="100%"
                  value={form.emailNotificationsEnabled}
                  onChange={(checked) => setForm({ ...form, emailNotificationsEnabled: checked })}
                />
                <Switch
                  label="Enable customer notifications"
                  labelPosition="start"
                  labelSpacing="spread"
                  width="100%"
                  value={form.customerNotificationsEnabled}
                  onChange={(checked) => setForm({ ...form, customerNotificationsEnabled: checked })}
                />
                <Switch
                  label="Enable admin operational alerts"
                  labelPosition="start"
                  labelSpacing="spread"
                  width="100%"
                  value={form.adminNotificationsEnabled}
                  onChange={(checked) => setForm({ ...form, adminNotificationsEnabled: checked })}
                />
              </Stack>
            </Stack>
          </Card>
        </div>

        <Button
          type="submit"
          variant="primary"
          size="lg"
          isLoading={saving}
          label={saving ? "Saving Settings..." : "Save Platform Settings"}
        />
      </form>

      {/* Branding Management */}
      <Card padding={6} elevation="low">
        <Stack gap={4}>
          <Stack gap={1}>
            <HStack gap={2} vAlign="center">
              <Palette className="h-5 w-5 text-[#18A999]" />
              <Heading level={2}>Brand Identity &amp; Logo Assets</Heading>
            </HStack>
            <Text color="secondary">
              Preview and replace centralized SVG/PNG brand assets used across the public
              site, customer workspace, and admin console.
            </Text>
          </Stack>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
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
          </div>
        </Stack>
      </Card>

      {/* Admin Security & 2FA */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card padding={6} elevation="low">
          <Stack gap={5}>
            <HStack gap={2} vAlign="center">
              <ShieldCheck className="h-5 w-5 text-[#18A999]" />
              <Heading level={2}>Administrator Security &amp; 2FA</Heading>
            </HStack>

            <div className="flex items-center justify-between">
              <Text weight="semibold">Two-Factor Authentication (TOTP)</Text>
              <GenericStatusBadge status={twoFactorEnabled ? "ACTIVE" : "INACTIVE"} />
            </div>

            {!twoFactorEnabled && !qrUrl && (
              <Button
                type="button"
                size="sm"
                variant="secondary"
                onClick={setup2FA}
                label="Enroll Admin 2FA"
              />
            )}

            {twoFactorEnabled && (
              <form onSubmit={disable2FA} className="flex flex-wrap gap-2">
                <div className="flex-1 min-w-44">
                  <TextInput
                    label="2FA code"
                    isLabelHidden
                    inputMode="numeric"
                    isRequired
                    placeholder="Enter 6-digit code to disable 2FA"
                    value={totpCode}
                    onChange={setTotpCode}
                  />
                </div>
                <Button type="submit" size="sm" variant="secondary" label="Disable 2FA" />
              </form>
            )}

            {qrUrl && (
              <form
                onSubmit={enable2FA}
                className="space-y-3 rounded-xl border border-[#E5EBEF] bg-[#F7F9FA] p-4"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={qrUrl} alt="Admin 2FA QR" className="h-40 w-40 rounded-lg" />
                <TextInput
                  label="Authenticator code"
                  isLabelHidden
                  inputMode="numeric"
                  isRequired
                  placeholder="Enter 6-digit authenticator code"
                  value={totpCode}
                  onChange={setTotpCode}
                />
                <Button type="submit" size="sm" variant="primary" label="Confirm & Activate 2FA" />
              </form>
            )}

            {backupCodes.length > 0 && (
              <Banner
                status="warning"
                title="Backup Codes"
                description={backupCodes.join(" • ")}
              />
            )}

            <form onSubmit={updateAdminPassword} className="border-t border-[#E5EBEF] pt-4">
              <Stack gap={3}>
                <HStack gap={1.5} vAlign="center">
                  <KeyRound className="h-3.5 w-3.5 text-[#123B50]" />
                  <Text type="label" weight="semibold">
                    Update Admin Password
                  </Text>
                </HStack>
                <TextInput
                  label="Current password"
                  isLabelHidden
                  type="password"
                  isRequired
                  size="lg"
                  placeholder="Current password"
                  value={currPass}
                  onChange={setCurrPass}
                />
                <TextInput
                  label="New password"
                  isLabelHidden
                  type="password"
                  isRequired
                  size="lg"
                  placeholder="New password"
                  value={newPass}
                  onChange={setNewPass}
                />
                <TextInput
                  label="Confirm new password"
                  isLabelHidden
                  type="password"
                  isRequired
                  size="lg"
                  placeholder="Confirm new password"
                  value={confirmPass}
                  onChange={setConfirmPass}
                />
                <Button type="submit" size="sm" variant="primary" label="Change Admin Password" />
              </Stack>
            </form>
          </Stack>
        </Card>

        <Card padding={6} elevation="low">
          <Stack gap={4}>
            <Heading level={2}>Active Admin Sessions &amp; Support Inbox</Heading>

            <div className="space-y-2">
              <Text type="label" weight="semibold">
                Active Admin Sessions
              </Text>
              {adminSessions.map((s) => (
                <div
                  key={s.id}
                  className="flex items-center justify-between rounded-lg border border-[#E5EBEF] p-2.5 text-xs"
                >
                  <div>
                    <p className="font-semibold text-[#123B50]">{s.ipAddress || "127.0.0.1"}</p>
                    <p className="text-[#718096]">{formatDateTime(s.createdAt)}</p>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => revokeAdminSession(s.id)}
                    label="Revoke"
                  />
                </div>
              ))}
            </div>

            <div className="space-y-2 border-t border-[#E5EBEF] pt-4">
              <HStack gap={2} vAlign="center">
                <Text type="label" weight="semibold">
                  Recent Support Tickets
                </Text>
                <Badge variant="neutral" label={supportTickets.length} />
              </HStack>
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
                          variant="secondary"
                          onClick={() => updateTicketStatus(t.id, "IN_PROGRESS")}
                          label="Mark In Progress"
                        />
                      )}
                      <Button
                        type="button"
                        size="sm"
                        variant="primary"
                        onClick={() => updateTicketStatus(t.id, "RESOLVED")}
                        label="Resolve"
                      />
                    </div>
                  )}
                </div>
              ))}
            </div>
          </Stack>
        </Card>
      </div>

      {/* Immutable Audit Trail */}
      <Card padding={6} elevation="low">
        <Stack gap={4}>
          <HStack gap={2} vAlign="center">
            <Activity className="h-5 w-5 text-[#18A999]" />
            <Heading level={2}>Admin Activity Audit Logs</Heading>
          </HStack>

          <div className="overflow-x-auto">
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
          </div>
        </Stack>
      </Card>
    </div>
  );
}
