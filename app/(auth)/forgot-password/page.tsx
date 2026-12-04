"use client";

import { useState } from "react";
import NextLink from "next/link";
import { Eye, EyeOff } from "lucide-react";
import { Card } from "@astryxdesign/core/Card";
import { Stack, HStack } from "@astryxdesign/core/Stack";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { Link } from "@astryxdesign/core/Link";
import { BrandLogo } from "@/components/brand/BrandLogo";

export default function ForgotPasswordPage() {
  const [step, setStep] = useState<"request" | "reset" | "done">("request");
  const [email, setEmail] = useState("");
  const [token, setToken] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPasswords, setShowPasswords] = useState(false);
  const [info, setInfo] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleRequest(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/password-reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setError(json.error || "Unable to process request.");
      } else {
        if (json.data?.devResetToken) {
          setToken(json.data.devResetToken);
          setInfo("Reset token generated (pre-filled for local development).");
        } else {
          setInfo("If an account matches that email, a reset token has been sent.");
        }
        setStep("reset");
      }
    } finally {
      setLoading(false);
    }
  }

  async function handleReset(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/password-reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "reset",
          token,
          password,
          confirmPassword,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setError(json.error || "Unable to reset password.");
      } else {
        setStep("done");
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F7F9FA] px-4 py-10">
      <NextLink href="/" className="mb-7">
        <BrandLogo variant="primary" size="lg" priority />
      </NextLink>

      <Card width="100%" maxWidth={440} padding={6} elevation="low">
        <Stack gap={5}>
          <Stack gap={1.5}>
            <Heading level={1}>Reset your password</Heading>
            <Text color="secondary">
              Recover access to your Exchora customer account securely.
            </Text>
          </Stack>

          {step === "request" && (
            <form onSubmit={handleRequest}>
              <Stack gap={4}>
                <TextInput
                  label="Registered Email"
                  htmlName="email"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  isRequired
                  size="lg"
                  placeholder="you@example.com"
                  value={email}
                  onChange={setEmail}
                />
                {error && <Banner status="error" title={error} />}
                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  width="100%"
                  isLoading={loading}
                  label={loading ? "Sending..." : "Send Reset Token"}
                />
              </Stack>
            </form>
          )}

          {step === "reset" && (
            <form onSubmit={handleReset}>
              <Stack gap={4}>
                {info && <Banner status="info" title={info} />}
                <TextInput
                  label="Reset Token"
                  htmlName="token"
                  isRequired
                  size="lg"
                  value={token}
                  onChange={setToken}
                />
                <HStack hAlign="end">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    label={showPasswords ? "Hide passwords" : "Show passwords"}
                    icon={
                      showPasswords ? (
                        <EyeOff className="h-3.5 w-3.5" />
                      ) : (
                        <Eye className="h-3.5 w-3.5" />
                      )
                    }
                    onClick={() => setShowPasswords((v) => !v)}
                  />
                </HStack>
                <TextInput
                  label="New Password"
                  htmlName="password"
                  type={showPasswords ? "text" : "password"}
                  autoComplete="new-password"
                  isRequired
                  size="lg"
                  value={password}
                  onChange={setPassword}
                />
                <TextInput
                  label="Confirm New Password"
                  htmlName="confirmPassword"
                  type={showPasswords ? "text" : "password"}
                  autoComplete="new-password"
                  isRequired
                  size="lg"
                  value={confirmPassword}
                  onChange={setConfirmPassword}
                />
                {error && <Banner status="error" title={error} />}
                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  width="100%"
                  isLoading={loading}
                  label={loading ? "Updating..." : "Set New Password"}
                />
              </Stack>
            </form>
          )}

          {step === "done" && (
            <Stack gap={4}>
              <Banner
                status="success"
                title="Password updated successfully"
                description="All older sessions have been revoked."
              />
              <Button
                href="/login"
                variant="primary"
                size="lg"
                width="100%"
                label="Proceed to Login"
              />
            </Stack>
          )}

          <Text type="supporting" justify="center" display="block">
            <Link href="/login" color="secondary">
              Back to Sign In
            </Link>
          </Text>
        </Stack>
      </Card>
    </div>
  );
}
