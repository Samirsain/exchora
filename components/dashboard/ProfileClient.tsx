"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ShieldCheck, KeyRound, Landmark, Trash2, CheckCircle2, FileCheck2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
  kycRecords: Array<{
    id: string;
    documentType: string;
    documentNumberLast4: string;
    status: string;
    reviewNote: string | null;
    submittedAt: string;
  }>;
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
  kycRecords,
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

  // KYC
  const [docType, setDocType] = useState("PAN Card");
  const [docLast4, setDocLast4] = useState("");
  const [kycPath, setKycPath] = useState("");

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
        setVerifyHint("Verification token sent to your email.");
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

  async function uploadKycFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append("file", file);
    fd.append("folder", "kyc");
    const res = await fetch("/api/uploads", { method: "POST", body: fd });
    const json = await res.json();
    if (res.ok && json.ok) setKycPath(json.data.storagePath);
    else setErrMsg(json.error || "KYC upload failed.");
  }

  async function submitKyc(e: React.FormEvent) {
    e.preventDefault();
    setErrMsg(null);
    const res = await fetch("/api/profile", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "submit_kyc",
        documentType: docType,
        documentNumberLast4: docLast4,
        documentStoragePath: kycPath,
      }),
    });
    const json = await res.json();
    if (!res.ok || !json.ok) setErrMsg(json.error || "KYC submission failed.");
    else {
      setStatusMsg("KYC document submitted for compliance review.");
      setKycPath("");
      setDocLast4("");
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
        <h1 className="font-[family-name:var(--font-jakarta)] text-2xl font-bold text-[#123B50]">
          Profile, KYC Verification &amp; Security
        </h1>
        <p className="text-sm text-[#718096]">
          Manage identity verification, encrypted INR payout accounts, and session security.
        </p>
      </div>

      {statusMsg && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-sm text-emerald-800">
          {statusMsg}
        </div>
      )}
      {errMsg && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-700">
          {errMsg}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Account Profile */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Personal Details</CardTitle>
              <GenericStatusBadge status={user.verificationStatus} />
            </div>
            <CardDescription>Account Status: {user.accountStatus}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <form onSubmit={saveProfile} className="space-y-3">
              <div className="space-y-1">
                <Label>Full Name</Label>
                <Input value={name} onChange={(e) => setName(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label>Email Address</Label>
                <Input value={user.email} disabled />
              </div>
              <div className="space-y-1">
                <Label>Mobile Number</Label>
                <Input value={phone} onChange={(e) => setPhone(e.target.value)} />
              </div>
              <Button type="submit">Save Profile</Button>
            </form>

            {!user.emailVerifiedAt && (
              <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs space-y-2">
                <p className="font-bold text-amber-900">Email Verification Pending</p>
                <Button type="button" size="sm" variant="outline" onClick={requestEmailVerification}>
                  Generate Verification Token
                </Button>
                {verifyHint && <p className="text-amber-800">{verifyHint}</p>}
                <form onSubmit={confirmEmailVerification} className="flex gap-2">
                  <Input
                    value={verifyToken}
                    onChange={(e) => setVerifyToken(e.target.value)}
                    placeholder="Paste verification token"
                  />
                  <Button type="submit" size="sm">Verify</Button>
                </form>
              </div>
            )}
          </CardContent>
        </Card>

        {/* KYC Submission */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileCheck2 className="h-4 w-4 text-[#18A999]" />
              KYC Verification
            </CardTitle>
            <CardDescription>
              Documents are stored in private, access-controlled storage.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <form onSubmit={submitKyc} className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label>Document Type</Label>
                  <select
                    value={docType}
                    onChange={(e) => setDocType(e.target.value)}
                    className="flex h-10 w-full rounded-lg border border-[#E5EBEF] bg-white px-3 text-sm"
                  >
                    <option value="PAN Card">PAN Card</option>
                    <option value="Passport">Passport</option>
                    <option value="Aadhaar Masked">Aadhaar (Masked)</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <Label>Last 4 Characters</Label>
                  <Input
                    required
                    maxLength={4}
                    value={docLast4}
                    onChange={(e) => setDocLast4(e.target.value)}
                    placeholder="1234"
                  />
                </div>
              </div>
              <div className="space-y-1">
                <Label>Upload KYC Document (PDF/PNG/JPG)</Label>
                <Input type="file" accept=".pdf,.png,.jpg,.jpeg,.webp" onChange={uploadKycFile} />
                {kycPath && (
                  <p className="flex items-center gap-1 text-xs text-emerald-700">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Ready to submit
                  </p>
                )}
              </div>
              <Button type="submit" variant="accent" disabled={!kycPath}>
                Submit KYC Record
              </Button>
            </form>

            {kycRecords.length > 0 && (
              <div className="space-y-2 border-t border-[#E5EBEF] pt-3">
                {kycRecords.map((k) => (
                  <div
                    key={k.id}
                    className="flex items-center justify-between rounded-lg border border-[#E5EBEF] bg-[#F7F9FA] p-2.5 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-[#123B50]">
                        {k.documentType} (••••{k.documentNumberLast4})
                      </p>
                      {k.reviewNote && <p className="text-[#718096]">{k.reviewNote}</p>}
                    </div>
                    <GenericStatusBadge status={k.status} />
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Beneficiaries */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Landmark className="h-4 w-4 text-[#18A999]" />
              Saved INR Beneficiaries
            </CardTitle>
            <CardDescription>
              Account numbers are encrypted at rest and masked in UI listings.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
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
                  <button
                    type="button"
                    onClick={() => removeBeneficiary(b.id)}
                    className="rounded-lg p-1.5 text-red-600 hover:bg-red-50 cursor-pointer"
                    aria-label="Delete beneficiary"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>

            <form onSubmit={addBeneficiary} className="grid gap-3 border-t border-[#E5EBEF] pt-4 sm:grid-cols-2">
              <Input
                required
                placeholder="Account Holder Name"
                value={benHolder}
                onChange={(e) => setBenHolder(e.target.value)}
              />
              <Input
                required
                placeholder="Bank Name"
                value={benBank}
                onChange={(e) => setBenBank(e.target.value)}
              />
              <Input
                required
                placeholder="Account Number"
                value={benAcct}
                onChange={(e) => setBenAcct(e.target.value)}
              />
              <Input
                required
                placeholder="IFSC Code (e.g. HDFC0001234)"
                value={benIfsc}
                onChange={(e) => setBenIfsc(e.target.value.toUpperCase())}
              />
              <Input
                placeholder="UPI ID (Optional)"
                value={benUpi}
                onChange={(e) => setBenUpi(e.target.value)}
              />
              <Button type="submit">Add Beneficiary</Button>
            </form>
          </CardContent>
        </Card>

        {/* Security & Sessions */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-[#18A999]" />
              Account Security &amp; 2FA
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            <form onSubmit={changePassword} className="space-y-2.5">
              <Label className="flex items-center gap-1.5">
                <KeyRound className="h-3.5 w-3.5" /> Change Password
              </Label>
              <Input
                type="password"
                required
                placeholder="Current password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
              />
              <Input
                type="password"
                required
                placeholder="New strong password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
              <Input
                type="password"
                required
                placeholder="Confirm new password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />
              <Button type="submit" size="sm">Update Password</Button>
            </form>

            <div className="border-t border-[#E5EBEF] pt-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-[#123B50]">
                  Two-Factor Authentication
                </span>
                <GenericStatusBadge
                  status={user.twoFactorEnabled ? "ACTIVE" : "INACTIVE"}
                />
              </div>
              {!user.twoFactorEnabled && !qrUrl && (
                <Button type="button" size="sm" variant="outline" onClick={setupTotp}>
                  Configure TOTP Authenticator
                </Button>
              )}
              {user.twoFactorEnabled && (
                <form onSubmit={disableTotp} className="flex gap-2">
                  <Input
                    required
                    placeholder="Enter 6-digit code to disable 2FA"
                    value={totpCode}
                    onChange={(e) => setTotpCode(e.target.value)}
                  />
                  <Button type="submit" size="sm" variant="outline">
                    Disable 2FA
                  </Button>
                </form>
              )}
              {qrUrl && (
                <form onSubmit={enableTotp} className="space-y-3 rounded-xl border border-[#E5EBEF] bg-[#F7F9FA] p-4">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={qrUrl} alt="TOTP QR Code" className="h-40 w-40 rounded-lg border border-[#E5EBEF]" />
                  <Input
                    required
                    placeholder="Enter 6-digit code"
                    value={totpCode}
                    onChange={(e) => setTotpCode(e.target.value)}
                  />
                  <Button type="submit" size="sm" variant="accent">Verify &amp; Enable 2FA</Button>
                </form>
              )}
              {backupCodes.length > 0 && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs">
                  <p className="font-bold text-amber-900">Save Backup Codes (shown once):</p>
                  <p className="mt-1 font-mono text-amber-800">{backupCodes.join(" • ")}</p>
                </div>
              )}
            </div>

            <div className="border-t border-[#E5EBEF] pt-4 space-y-2">
              <Label>Active Sessions</Label>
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
                  >
                    Revoke
                  </Button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

