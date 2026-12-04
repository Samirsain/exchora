"use client";

import { useState } from "react";
import NextLink from "next/link";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ShieldCheck, Lock, Eye, EyeOff } from "lucide-react";
import { Card } from "@astryxdesign/core/Card";
import { Stack, HStack } from "@astryxdesign/core/Stack";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { Divider } from "@astryxdesign/core/Divider";
import { Link } from "@astryxdesign/core/Link";
import { loginSchema } from "@/lib/validations/schemas";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { navigateAfterAuth } from "@/lib/auth/client";
import type { z } from "zod";

type LoginFormValues = z.input<typeof loginSchema>;

export default function LoginPage() {
  const [serverError, setServerError] = useState<string | null>(null);
  const [needsTotp, setNeedsTotp] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [redirecting, setRedirecting] = useState(false);

  const {
    handleSubmit,
    setValue,
    control,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "", totpCode: "", rememberMe: false },
  });

  const emailVal = useWatch({ control, name: "email" }) || "";
  const passwordVal = useWatch({ control, name: "password" }) || "";
  const totpVal = useWatch({ control, name: "totpCode" }) || "";
  const rememberMeVal = Boolean(useWatch({ control, name: "rememberMe" }));

  async function onSubmit(values: LoginFormValues) {
    setServerError(null);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify(values),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        if (json.code === "TWO_FACTOR_REQUIRED") {
          setNeedsTotp(true);
          setServerError("Enter the 6-digit code from your authenticator app.");
          return;
        }
        setServerError(json.error || "Unable to sign in.");
        return;
      }

      setRedirecting(true);
      const params = new URLSearchParams(window.location.search);
      const redirectParam = params.get("redirect");
      const safeRedirect =
        redirectParam && redirectParam.startsWith("/") && !redirectParam.startsWith("//")
          ? redirectParam
          : null;
      navigateAfterAuth(safeRedirect || json.data.redirectTo || "/dashboard");
    } catch {
      setServerError("Network error while signing in.");
    }
  }

  const busy = isSubmitting || redirecting;

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F7F9FA] px-4 py-10">
      <NextLink href="/" className="mb-7">
        <BrandLogo variant="primary" size="lg" priority />
      </NextLink>

      <Card width="100%" maxWidth={440} padding={6} elevation="low">
        <Stack gap={5}>
          <Stack gap={1.5}>
            <Heading level={1}>Welcome back</Heading>
            <Text color="secondary">
              Sign in to access your Exchora exchange dashboard and payout status.
            </Text>
          </Stack>

          <form onSubmit={handleSubmit(onSubmit)}>
            <Stack gap={4}>
              <TextInput
                label="Email Address or User ID"
                htmlName="email"
                type="text"
                autoComplete="username"
                enterKeyHint="next"
                autoCapitalize="none"
                hasAutoCorrect={false}
                placeholder="you@example.com"
                size="lg"
                isDisabled={busy}
                value={emailVal}
                onChange={(val) => setValue("email", val, { shouldValidate: true })}
                status={
                  errors.email?.message
                    ? { type: "error", message: errors.email.message }
                    : undefined
                }
              />

              <Stack gap={1.5}>
                <HStack hAlign="between" vAlign="center">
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
                  <Link href="/forgot-password" size="sm">
                    Forgot password?
                  </Link>
                </HStack>

                <TextInput
                  label="Password"
                  htmlName="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  enterKeyHint={needsTotp ? "next" : "go"}
                  placeholder="••••••••"
                  size="lg"
                  isDisabled={busy}
                  value={passwordVal}
                  onChange={(val) => setValue("password", val, { shouldValidate: true })}
                  status={
                    errors.password?.message
                      ? { type: "error", message: errors.password.message }
                      : undefined
                  }
                />
              </Stack>

              {needsTotp && (
                <TextInput
                  label="Two-Factor Code (6 digits or backup)"
                  htmlName="totpCode"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  enterKeyHint="go"
                  placeholder="123456"
                  size="lg"
                  isDisabled={busy}
                  value={totpVal}
                  onChange={(val) => setValue("totpCode", val)}
                />
              )}

              <CheckboxInput
                label="Remember my session for 30 days"
                htmlName="rememberMe"
                value={rememberMeVal}
                isDisabled={busy}
                onChange={(checked) => setValue("rememberMe", checked)}
              />

              {serverError && <Banner status="error" title={serverError} />}

              <Button
                type="submit"
                variant="primary"
                size="lg"
                width="100%"
                isLoading={busy}
                icon={<Lock className="h-4 w-4" />}
                label={
                  redirecting
                    ? "Opening workspace..."
                    : isSubmitting
                      ? "Signing in..."
                      : "Sign In"
                }
              />
            </Stack>
          </form>

          <Divider />

          <Stack gap={2} hAlign="center">
            <Text type="supporting" color="secondary">
              Don&apos;t have an account?{" "}
              <Link href="/register" weight="semibold">
                Create Account
              </Link>
            </Text>
            <HStack gap={1.5} vAlign="center">
              <ShieldCheck className="h-3.5 w-3.5 text-[#18A999]" />
              <Link href="/admin/login" size="sm" color="secondary">
                Administrator Portal Login
              </Link>
            </HStack>
          </Stack>
        </Stack>
      </Card>
    </div>
  );
}
