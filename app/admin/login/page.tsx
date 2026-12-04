"use client";

import { useState } from "react";
import NextLink from "next/link";
import { ShieldCheck, Eye, EyeOff } from "lucide-react";
import { Card } from "@astryxdesign/core/Card";
import { Stack, HStack } from "@astryxdesign/core/Stack";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { Badge } from "@astryxdesign/core/Badge";
import { TextInput } from "@astryxdesign/core/TextInput";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { Divider } from "@astryxdesign/core/Divider";
import { Link } from "@astryxdesign/core/Link";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { navigateAfterAuth } from "@/lib/auth/client";

export default function AdminLoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [totpCode, setTotpCode] = useState("");
  const [showPassword, setShowPassword] = useState(false);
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
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#123B50] px-4 py-10">
      <NextLink href="/" className="mb-7">
        <BrandLogo variant="light" size="lg" priority />
      </NextLink>

      <Card width="100%" maxWidth={440} padding={6} elevation="high">
        <Stack gap={5}>
          <Stack gap={2}>
            <div>
              <Badge
                variant="teal"
                icon={<ShieldCheck className="h-3.5 w-3.5" />}
                label="Authorized Personnel Only"
              />
            </div>
            <Heading level={1}>Admin Operations Console</Heading>
            <Text color="secondary">
              Sign in to manage USD/INR rates, verify payments, and execute payouts.
            </Text>
          </Stack>

          <form onSubmit={handleSubmit}>
            <Stack gap={4}>
              <TextInput
                label="Admin User ID or Email"
                htmlName="email"
                type="text"
                autoComplete="username"
                autoCapitalize="none"
                hasAutoCorrect={false}
                isRequired
                isDisabled={busy}
                size="lg"
                placeholder="adminexchora"
                value={email}
                onChange={setEmail}
              />

              <Stack gap={1.5}>
                <HStack hAlign="end">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    label={showPassword ? "Hide password" : "Show password"}
                    icon={
                      showPassword ? (
                        <EyeOff className="h-3.5 w-3.5" />
                      ) : (
                        <Eye className="h-3.5 w-3.5" />
                      )
                    }
                    onClick={() => setShowPassword((prev) => !prev)}
                  />
                </HStack>

                <TextInput
                  label="Password"
                  htmlName="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  isRequired
                  isDisabled={busy}
                  size="lg"
                  placeholder="••••••••"
                  value={password}
                  onChange={setPassword}
                />
              </Stack>

              {needsTotp && (
                <TextInput
                  label="2FA Authenticator Code"
                  htmlName="totpCode"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  isRequired
                  isDisabled={busy}
                  size="lg"
                  placeholder="6-digit code or backup code"
                  value={totpCode}
                  onChange={setTotpCode}
                />
              )}

              {error && <Banner status="error" title={error} />}

              <Button
                type="submit"
                variant="primary"
                size="lg"
                width="100%"
                isLoading={busy}
                label={
                  redirecting
                    ? "Opening Admin Console..."
                    : loading
                      ? "Authenticating..."
                      : "Sign In to Admin Console"
                }
              />
            </Stack>
          </form>

          <Divider />

          <Text type="supporting" justify="center" display="block">
            <Link href="/" color="secondary">
              Return to Exchora Public Site
            </Link>
          </Text>
        </Stack>
      </Card>
    </div>
  );
}
