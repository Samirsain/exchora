"use client";

import { useState } from "react";
import Link from "next/link";
import { ShieldCheck, Loader2 } from "lucide-react";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { navigateAfterAuth } from "@/lib/auth/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";

export default function AdminLoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [totpCode, setTotpCode] = useState("");
  const [needsTotp, setNeedsTotp] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [redirecting, setRedirecting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          email,
          password,
          totpCode: totpCode || undefined,
          portal: "ADMIN",
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        if (json.code === "TWO_FACTOR_REQUIRED") {
          setNeedsTotp(true);
          setError("Enter your 6-digit authenticator verification code.");
          return;
        }
        setError(json.error || "Invalid administrator credentials.");
        return;
      }

      if (json.data.user.role !== "ADMIN") {
        setError("This account does not have administrator privileges.");
        return;
      }

      setRedirecting(true);
      navigateAfterAuth("/admin");
    } catch {
      setError("Network error while signing in.");
    } finally {
      setLoading(false);
    }
  }

  const busy = loading || redirecting;

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#123B50] px-4 py-12">
      <Link href="/" className="mb-8">
        <BrandLogo variant="light" size="lg" priority />
      </Link>

      <Card className="w-full max-w-md border-white/15 bg-white">
        <CardHeader>
          <div className="mb-1 flex items-center justify-between">
            <Badge variant="navy">
              <ShieldCheck className="h-3.5 w-3.5 text-[#18A999]" />
              Authorized Personnel Only
            </Badge>
          </div>
          <CardTitle className="text-2xl">Admin Operations Console</CardTitle>
          <CardDescription>
            Sign in to manage USD/INR rates, verify payments, and execute payouts.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="admin-email">Admin User ID or Email</Label>
              <Input
                id="admin-email"
                type="text"
                autoComplete="username"
                required
                disabled={busy}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="adminexchora"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="admin-password">Password</Label>
              <PasswordInput
                id="admin-password"
                autoComplete="current-password"
                required
                disabled={busy}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
              />
            </div>
            {needsTotp && (
              <div className="space-y-1.5 rounded-xl border border-[#18A999]/30 bg-[#18A999]/5 p-3">
                <Label htmlFor="admin-totp">2FA Authenticator Code</Label>
                <Input
                  id="admin-totp"
                  required
                  disabled={busy}
                  value={totpCode}
                  onChange={(e) => setTotpCode(e.target.value)}
                  placeholder="6-digit code or backup code"
                />
              </div>
            )}

            {error && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                {error}
              </div>
            )}

            <Button type="submit" className="w-full" size="lg" disabled={busy}>
              {busy && <Loader2 className="h-4 w-4 animate-spin" />}
              {redirecting
                ? "Opening Admin Console..."
                : loading
                  ? "Authenticating..."
                  : "Sign In to Admin Console"}
            </Button>
          </form>

          <div className="mt-5 border-t border-[#E5EBEF] pt-4 text-center text-xs text-[#718096]">
            <Link href="/" className="hover:text-[#123B50]">
              Return to Exchora Public Site
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
