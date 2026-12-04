"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ShieldCheck, KeyRound, Landmark, Trash2 } from "lucide-react";
import { Card } from "@astryxdesign/core/Card";
import { Stack, HStack } from "@astryxdesign/core/Stack";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { IconButton } from "@astryxdesign/core/IconButton";
import { GenericStatusBadge } from "@/components/ui/status-badge";
import { formatDateTime } from "@/lib/utils";

interface ProfileClientProps {
  user: {
    id: string;
    name: string;
    email: string;
    phone: string | null;
    verificationStatus: string;
    accountStatus: string;
    emailVerifiedAt: string | null;
    twoFactorEnabled: boolean;
  };
  beneficiaries: Array<{
    id: string;
    accountHolderName: string;
    bankName: string;
    accountNumberMasked: string;
    ifscCode: string;
    upiId: string | null;
    isDefault: boolean;
  }>;
  sessions: Array<{
    id: string;
    userAgent: string | null;
    ipAddress: string | null;
    rememberMe: boolean;
    createdAt: string;
    expiresAt: string;
  }>;
}

export function ProfileClient({
  user,
  beneficiaries,
  sessions,
}: ProfileClientProps) {
  const router = useRouter();
  const [name, setName] = useState(user.name);
  const [phone, setPhone] = useState(user.phone || "");
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errMsg, setErrMsg] = useState<string | null>(null);

  // Email verification
  const [verifyToken, setVerifyToken] = useState("");
  const [verifyHint, setVerifyHint] = useState<string | null>(null);

  // Password
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  // Beneficiary
  const [benHolder, setBenHolder] = useState(user.name);
  const [benBank, setBenBank] = useState("");
  const [benAcct, setBenAcct] = useState("");
  const [benIfsc, setBenIfsc] = useState("");
  const [benUpi, setBenUpi] = useState("");

  // 2FA
  const [qrUrl, setQrUrl] = useState<string | null>(null);
  const [totpCode, setTotpCode] = useState("");
  const [backupCodes, setBackupCodes] = useState<string[]>([]);

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    setErrMsg(null);
    const res = await fetch("/api/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, phone }),
    });
    const json = await res.json();
    if (!res.ok || !json.ok) setErrMsg(json.error || "Update failed.");
    else {
      setStatusMsg("Profile updated.");
      router.refresh();
    }
  }

  async function requestEmailVerification() {
    const res = await fetch("/api/auth/verify-email", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "resend" }),
    });
    const json = await res.json();
    if (json.ok) {
      if (json.data?.verificationTokenHint) {
        setVerifyToken(json.data.verificationTokenHint);
        setVerifyHint("Verification token generated for local testing.");
      } else {
        setVerifyHint("Verification token sent to your notifications inbox.");
      }
    }
  }

  async function confirmEmailVerification(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/auth/verify-email", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token: verifyToken }),
    });
    const json = await res.json();
    if (!res.ok || !json.ok) setErrMsg(json.error || "Invalid verification token.");
    else {
      setStatusMsg("Email verified successfully.");
      router.refresh();
    }
  }

  async function changePassword(e: React.FormEvent) {
    e.preventDefault();
    setErrMsg(null);
    const res = await fetch("/api/profile", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "change_password",
        currentPassword,
        newPassword,
        confirmPassword,
      }),
    });
    const json = await res.json();
    if (!res.ok || !json.ok) setErrMsg(json.error || "Password update failed.");
    else {
      setStatusMsg("Password changed successfully.");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    }
  }

  async function addBeneficiary(e: React.FormEvent) {
    e.preventDefault();
    setErrMsg(null);
    const res = await fetch("/api/beneficiaries", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        accountHolderName: benHolder,
        bankName: benBank,
        accountNumber: benAcct,
        ifscCode: benIfsc,
        upiId: benUpi,
        isDefault: beneficiaries.length === 0,
      }),
    });
    const json = await res.json();
    if (!res.ok || !json.ok) setErrMsg(json.error || "Could not add beneficiary.");
    else {
      setStatusMsg("Beneficiary bank account added.");
      setBenBank("");
      setBenAcct("");
      setBenIfsc("");
      setBenUpi("");
      router.refresh();
    }
  }

  async function removeBeneficiary(id: string) {
    setErrMsg(null);
    const res = await fetch(`/api/beneficiaries?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    const json = await res.json();
    if (!res.ok || !json.ok) setErrMsg(json.error || "Could not remove beneficiary.");
    else router.refresh();
  }

  async function disableTotp(e: React.FormEvent) {
    e.preventDefault();
    setErrMsg(null);
    const res = await fetch("/api/auth/2fa", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "disable", code: totpCode }),
    });
    const json = await res.json();
    if (!res.ok || !json.ok) setErrMsg(json.error || "Invalid 2FA code.");
    else {
      setTotpCode("");
      setStatusMsg("Two-factor authentication disabled.");
      router.refresh();
    }
  }

  async function setupTotp() {
    const res = await fetch("/api/auth/2fa", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "setup" }),
    });
    const json = await res.json();
    if (json.ok) setQrUrl(json.data.qrDataUrl);
  }

  async function enableTotp(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/auth/2fa", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "enable", code: totpCode }),
    });
    const json = await res.json();
    if (!res.ok || !json.ok) setErrMsg(json.error || "Invalid 2FA code.");
    else {
      setBackupCodes(json.data.backupCodes || []);
      setQrUrl(null);
      setTotpCode("");
      setStatusMsg("Two-factor authentication enabled.");
      router.refresh();
    }
  }

  async function revokeSession(sessionId: string) {
    await fetch("/api/profile", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "revoke_session", sessionId }),
    });
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <div>
        <Heading level={1}>Profile, Beneficiaries &amp; Security</Heading>
        <Text color="secondary">
          Manage your profile details, encrypted INR payout accounts, and session security.
        </Text>
      </div>

      {statusMsg && <Banner status="success" title={statusMsg} />}
      {errMsg && <Banner status="error" title={errMsg} />}

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Account Profile */}
        <Card padding={6} elevation="low">
          <Stack gap={4}>
            <div className="flex items-center justify-between gap-2">
              <Stack gap={0.5}>
                <Heading level={2}>Personal Details</Heading>
                <Text type="supporting" color="secondary">
                  {user.emailVerifiedAt ? "Email Verified" : "Account Active — Ready for Exchanges"}
                </Text>
              </Stack>
              <GenericStatusBadge status={user.accountStatus} />
            </div>

            <form onSubmit={saveProfile}>
              <Stack gap={3}>
                <TextInput
                  label="Full Name"
                  htmlName="name"
                  size="lg"
                  value={name}
                  onChange={setName}
                />
                <TextInput
                  label="Email Address"
                  htmlName="email"
                  size="lg"
                  isDisabled
                  value={user.email}
                />
                <TextInput
                  label="Mobile Number"
                  htmlName="phone"
                  type="tel"
                  inputMode="tel"
                  size="lg"
                  value={phone}
                  onChange={setPhone}
                />
                <Button type="submit" variant="primary" label="Save Profile" />
              </Stack>
            </form>

            {!user.emailVerifiedAt && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs">
                <Stack gap={2}>
                  <Text type="label" weight="bold">
                    Optional Email Verification
                  </Text>
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    onClick={requestEmailVerification}
                    label="Generate Verification Token"
                  />
                  {verifyHint && <Text type="supporting">{verifyHint}</Text>}
                  <form onSubmit={confirmEmailVerification} className="flex flex-wrap gap-2">
                    <div className="flex-1 min-w-44">
                      <TextInput
                        label="Verification token"
                        isLabelHidden
                        htmlName="verifyToken"
                        placeholder="Paste verification token"
                        value={verifyToken}
                        onChange={setVerifyToken}
                      />
                    </div>
                    <Button type="submit" size="sm" variant="primary" label="Verify" />
                  </form>
                </Stack>
              </div>
            )}
          </Stack>
        </Card>

        {/* Beneficiaries */}
        <Card padding={6} elevation="low">
          <Stack gap={4}>
            <Stack gap={0.5}>
              <HStack gap={2} vAlign="center">
                <Landmark className="h-4 w-4 text-[#18A999]" />
                <Heading level={2}>Saved INR Beneficiaries</Heading>
              </HStack>
              <Text type="supporting" color="secondary">
                Account numbers are encrypted at rest and masked in UI listings.
              </Text>
            </Stack>

            <div className="space-y-2">
              {beneficiaries.map((b) => (
                <div
                  key={b.id}
                  className="flex items-center justify-between rounded-xl border border-[#E5EBEF] bg-[#F7F9FA] p-3 text-xs"
                >
                  <div>
                    <p className="font-bold text-[#123B50]">
                      {b.bankName} — {b.accountNumberMasked}
                    </p>
                    <p className="text-[#718096]">
                      {b.accountHolderName} • IFSC: {b.ifscCode}
                    </p>
                  </div>
                  <IconButton
                    label="Delete beneficiary"
                    variant="destructive"
                    size="sm"
                    onClick={() => removeBeneficiary(b.id)}
                    icon={<Trash2 className="h-4 w-4" />}
                  />
                </div>
              ))}
            </div>

            <form
              onSubmit={addBeneficiary}
              className="grid gap-3 border-t border-[#E5EBEF] pt-4 sm:grid-cols-2"
            >
              <TextInput
                label="Account Holder Name"
                isRequired
                size="lg"
                placeholder="Full Name"
                value={benHolder}
                onChange={setBenHolder}
              />
              <TextInput
                label="Bank Name"
                isRequired
                size="lg"
                placeholder="HDFC Bank"
                value={benBank}
                onChange={setBenBank}
              />
              <TextInput
                label="Account Number"
                isRequired
                inputMode="numeric"
                size="lg"
                placeholder="50100492817419"
                value={benAcct}
                onChange={setBenAcct}
              />
              <TextInput
                label="IFSC Code"
                isRequired
                autoCapitalize="characters"
                size="lg"
                placeholder="HDFC0001234"
                value={benIfsc}
                onChange={(val) => setBenIfsc(val.toUpperCase())}
              />
              <TextInput
                label="UPI ID"
                isOptional
                size="lg"
                placeholder="name@okhdfcbank"
                value={benUpi}
                onChange={setBenUpi}
              />
              <div className="flex items-end">
                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  width="100%"
                  label="Add Beneficiary"
                />
              </div>
            </form>
          </Stack>
        </Card>

        {/* Security & Sessions */}
        <div className="lg:col-span-2">
          <Card padding={6} elevation="low">
            <Stack gap={5}>
              <HStack gap={2} vAlign="center">
                <ShieldCheck className="h-4 w-4 text-[#18A999]" />
                <Heading level={2}>Account Security &amp; 2FA</Heading>
              </HStack>

              <div className="grid gap-8 md:grid-cols-2">
                <div className="space-y-5">
                  <form onSubmit={changePassword}>
                    <Stack gap={3}>
                      <HStack gap={1.5} vAlign="center">
                        <KeyRound className="h-3.5 w-3.5 text-[#123B50]" />
                        <Text type="label" weight="semibold">
                          Change Password
                        </Text>
                      </HStack>
                      <TextInput
                        label="Current password"
                        isLabelHidden
                        type="password"
                        isRequired
                        size="lg"
                        placeholder="Current password"
                        value={currentPassword}
                        onChange={setCurrentPassword}
                      />
                      <TextInput
                        label="New strong password"
                        isLabelHidden
                        type="password"
                        isRequired
                        size="lg"
                        placeholder="New strong password"
                        value={newPassword}
                        onChange={setNewPassword}
                      />
                      <TextInput
                        label="Confirm new password"
                        isLabelHidden
                        type="password"
                        isRequired
                        size="lg"
                        placeholder="Confirm new password"
                        value={confirmPassword}
                        onChange={setConfirmPassword}
                      />
                      <Button type="submit" size="sm" variant="primary" label="Update Password" />
                    </Stack>
                  </form>

                  <div className="space-y-3 border-t border-[#E5EBEF] pt-4">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-semibold text-[#123B50]">
                        Two-Factor Authentication
                      </span>
                      <GenericStatusBadge
                        status={user.twoFactorEnabled ? "ACTIVE" : "INACTIVE"}
                      />
                    </div>
                    {!user.twoFactorEnabled && !qrUrl && (
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        onClick={setupTotp}
                        label="Configure TOTP Authenticator"
                      />
                    )}
                    {user.twoFactorEnabled && (
                      <form onSubmit={disableTotp} className="flex flex-wrap gap-2">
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
                        onSubmit={enableTotp}
                        className="space-y-3 rounded-xl border border-[#E5EBEF] bg-[#F7F9FA] p-4"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={qrUrl}
                          alt="TOTP QR Code"
                          className="h-40 w-40 rounded-lg border border-[#E5EBEF]"
                        />
                        <TextInput
                          label="Enter 6-digit code"
                          isLabelHidden
                          inputMode="numeric"
                          isRequired
                          placeholder="Enter 6-digit code"
                          value={totpCode}
                          onChange={setTotpCode}
                        />
                        <Button
                          type="submit"
                          size="sm"
                          variant="primary"
                          label="Verify & Enable 2FA"
                        />
                      </form>
                    )}
                    {backupCodes.length > 0 && (
                      <Banner
                        status="warning"
                        title="Save Backup Codes (shown once):"
                        description={backupCodes.join(" • ")}
                      />
                    )}
                  </div>
                </div>

                <div className="space-y-2 border-t border-[#E5EBEF] pt-4 md:border-l md:border-t-0 md:pl-8 md:pt-0">
                  <Text type="label" weight="semibold">
                    Active Sessions
                  </Text>
                  {sessions.map((s) => (
                    <div
                      key={s.id}
                      className="flex items-center justify-between rounded-lg border border-[#E5EBEF] p-2.5 text-xs"
                    >
                      <div className="min-w-0 pr-2">
                        <p className="truncate font-semibold text-[#123B50]">
                          {s.ipAddress || "Unknown IP"} • {s.rememberMe ? "Remembered" : "Standard"}
                        </p>
                        <p className="truncate text-[#718096]">
                          Created {formatDateTime(s.createdAt)}
                        </p>
                      </div>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => revokeSession(s.id)}
                        label="Revoke"
                      />
                    </div>
                  ))}
                </div>
              </div>
            </Stack>
          </Card>
        </div>
      </div>
    </div>
  );
}
