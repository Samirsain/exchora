"use client";

import { useState } from "react";
import NextLink from "next/link";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowRight, Eye, EyeOff } from "lucide-react";
import { Card } from "@astryxdesign/core/Card";
import { Stack, HStack } from "@astryxdesign/core/Stack";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { StatusDot } from "@astryxdesign/core/StatusDot";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { Divider } from "@astryxdesign/core/Divider";
import { Link } from "@astryxdesign/core/Link";
import { registerSchema } from "@/lib/validations/schemas";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { navigateAfterAuth } from "@/lib/auth/client";
import type { z } from "zod";

type RegisterFormValues = z.input<typeof registerSchema>;

const PASSWORD_RULES = [
  { label: "8+ chars", test: (p: string) => p.length >= 8 },
  { label: "Uppercase", test: (p: string) => /[A-Z]/.test(p) },
  { label: "Lowercase", test: (p: string) => /[a-z]/.test(p) },
  { label: "Number", test: (p: string) => /[0-9]/.test(p) },
  { label: "Symbol", test: (p: string) => /[^A-Za-z0-9]/.test(p) },
];

export default function RegisterPage() {
  const [serverError, setServerError] = useState<string | null>(null);
  const [showPasswords, setShowPasswords] = useState(false);
  const [redirecting, setRedirecting] = useState(false);

  const {
    handleSubmit,
    setValue,
    control,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    mode: "onBlur",
    defaultValues: {
      name: "",
      email: "",
      phone: "",
      password: "",
      confirmPassword: "",
    },
  });

  const nameVal = useWatch({ control, name: "name" }) || "";
  const emailVal = useWatch({ control, name: "email" }) || "";
  const phoneVal = useWatch({ control, name: "phone" }) || "";
  const passwordVal = useWatch({ control, name: "password" }) || "";
  const confirmVal = useWatch({ control, name: "confirmPassword" }) || "";
  const termsVal = Boolean(useWatch({ control, name: "termsAccepted" }));

  async function onSubmit(values: RegisterFormValues) {
    setServerError(null);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify(values),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setServerError(json.error || "Unable to create account.");
        return;
      }
      setRedirecting(true);
      navigateAfterAuth("/dashboard");
    } catch {
      setServerError("Network error while creating your account.");
    }
  }

  const busy = isSubmitting || redirecting;

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F7F9FA] px-4 py-10">
      <NextLink href="/" className="mb-7">
        <BrandLogo variant="primary" size="lg" priority />
      </NextLink>

      <Card width="100%" maxWidth={520} padding={6} elevation="low">
        <Stack gap={5}>
          <Stack gap={1.5}>
            <Heading level={1}>Create your Exchora account</Heading>
            <Text color="secondary">
              Lock live USD-to-INR exchange quotes and track every payout transparently.
            </Text>
          </Stack>

          <form onSubmit={handleSubmit(onSubmit)}>
            <Stack gap={4}>
              <TextInput
                label="Full Name"
                htmlName="name"
                autoComplete="name"
                enterKeyHint="next"
                autoCapitalize="words"
                placeholder="Full Name as per Bank"
                size="lg"
                isRequired
                isDisabled={busy}
                value={nameVal}
                onChange={(val) => setValue("name", val, { shouldValidate: true })}
                status={
                  errors.name?.message
                    ? { type: "error", message: errors.name.message }
                    : undefined
                }
              />

              <div className="grid gap-4 sm:grid-cols-2">
                <TextInput
                  label="Email Address"
                  htmlName="email"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  enterKeyHint="next"
                  autoCapitalize="none"
                  placeholder="you@example.com"
                  size="lg"
                  isRequired
                  isDisabled={busy}
                  value={emailVal}
                  onChange={(val) => setValue("email", val, { shouldValidate: true })}
                  status={
                    errors.email?.message
                      ? { type: "error", message: errors.email.message }
                      : undefined
                  }
                />
                <TextInput
                  label="Mobile Number"
                  htmlName="phone"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  enterKeyHint="next"
                  placeholder="+91 98765 43210"
                  size="lg"
                  isRequired
                  isDisabled={busy}
                  value={phoneVal}
                  onChange={(val) => setValue("phone", val, { shouldValidate: true })}
                  status={
                    errors.phone?.message
                      ? { type: "error", message: errors.phone.message }
                      : undefined
                  }
                />
              </div>

              <Stack gap={2}>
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
                    onClick={() => setShowPasswords((prev) => !prev)}
                  />
                </HStack>

                <div className="grid gap-4 sm:grid-cols-2">
                  <TextInput
                    label="Password"
                    htmlName="password"
                    type={showPasswords ? "text" : "password"}
                    autoComplete="new-password"
                    enterKeyHint="next"
                    placeholder="Create strong password"
                    size="lg"
                    isRequired
                    isDisabled={busy}
                    value={passwordVal}
                    onChange={(val) => setValue("password", val, { shouldValidate: true })}
                    status={
                      errors.password?.message
                        ? { type: "error", message: errors.password.message }
                        : undefined
                    }
                  />
                  <TextInput
                    label="Confirm Password"
                    htmlName="confirmPassword"
                    type={showPasswords ? "text" : "password"}
                    autoComplete="new-password"
                    enterKeyHint="done"
                    placeholder="Re-enter password"
                    size="lg"
                    isRequired
                    isDisabled={busy}
                    value={confirmVal}
                    onChange={(val) =>
                      setValue("confirmPassword", val, { shouldValidate: true })
                    }
                    status={
                      errors.confirmPassword?.message
                        ? { type: "error", message: errors.confirmPassword.message }
                        : undefined
                    }
                  />
                </div>
              </Stack>

              {/* Live Astryx StatusDot Password Checklist */}
              <HStack gap={2} wrap="wrap">
                {PASSWORD_RULES.map((rule) => {
                  const met = rule.test(passwordVal);
                  return (
                    <span
                      key={rule.label}
                      className="inline-flex items-center rounded-full border border-[#E5EBEF] bg-[#F7F9FA] px-2.5 py-1"
                    >
                      <HStack gap={1.5} vAlign="center">
                        <StatusDot
                          variant={met ? "success" : "neutral"}
                          label={`${rule.label} requirement ${met ? "met" : "pending"}`}
                        />
                        <Text
                          type="supporting"
                          size="xsm"
                          weight={met ? "semibold" : "normal"}
                          color={met ? "accent" : "secondary"}
                        >
                          {rule.label}
                        </Text>
                      </HStack>
                    </span>
                  );
                })}
              </HStack>

              <Stack gap={1}>
                <CheckboxInput
                  label="I agree to the Terms, Privacy Policy & settlement rules"
                  htmlName="termsAccepted"
                  isDisabled={busy}
                  value={termsVal}
                  onChange={(checked) =>
                    setValue("termsAccepted", checked as true, { shouldValidate: true })
                  }
                  status={
                    errors.termsAccepted?.message
                      ? { type: "error", message: errors.termsAccepted.message }
                      : undefined
                  }
                />
                <HStack gap={3} paddingInlineStart={6}>
                  <Link href="/legal/terms" size="sm">
                    Read Terms
                  </Link>
                  <Link href="/legal/privacy" size="sm">
                    Read Privacy Policy
                  </Link>
                </HStack>
              </Stack>

              {serverError && <Banner status="error" title={serverError} />}

              <Button
                type="submit"
                variant="primary"
                size="lg"
                width="100%"
                isLoading={busy}
                endContent={<ArrowRight className="h-4 w-4" />}
                label={
                  redirecting
                    ? "Opening your dashboard..."
                    : isSubmitting
                      ? "Creating account..."
                      : "Create Account"
                }
              />
            </Stack>
          </form>

          <Divider />

          <Text type="supporting" color="secondary" justify="center" display="block">
            Already registered?{" "}
            <Link href="/login" weight="semibold">
              Sign In
            </Link>
          </Text>
        </Stack>
      </Card>
    </div>
  );
}
