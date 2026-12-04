"use client";

import { useState } from "react";
import Link from "next/link";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowRight, Check, Loader2 } from "lucide-react";
import { registerSchema } from "@/lib/validations/schemas";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { navigateAfterAuth } from "@/lib/auth/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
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
  const [redirecting, setRedirecting] = useState(false);

  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    mode: "onBlur",
  });

  const passwordVal = useWatch({ control, name: "password" }) || "";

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
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F7F9FA] px-4 py-12">
      <Link href="/" className="mb-8">
        <BrandLogo variant="primary" size="lg" priority />
      </Link>

      <Card className="w-full max-w-lg">
        <CardHeader>
          <CardTitle className="text-2xl">Create your Exchora account</CardTitle>
          <CardDescription>
            Lock live USD-to-INR exchange quotes and track every payout transparently.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="reg-name">Full Name</Label>
              <Input
                id="reg-name"
                autoComplete="name"
                placeholder="Aarav Mehta"
                disabled={busy}
                {...register("name")}
              />
              {errors.name && (
                <p className="text-xs text-red-600">{errors.name.message}</p>
              )}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="reg-email">Email Address</Label>
                <Input
                  id="reg-email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  disabled={busy}
                  {...register("email")}
                />
                {errors.email && (
                  <p className="text-xs text-red-600">{errors.email.message}</p>
                )}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="reg-phone">Mobile Number</Label>
                <Input
                  id="reg-phone"
                  type="tel"
                  autoComplete="tel"
                  placeholder="+91 98765 43210"
                  disabled={busy}
                  {...register("phone")}
                />
                {errors.phone && (
                  <p className="text-xs text-red-600">{errors.phone.message}</p>
                )}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="reg-pass">Password</Label>
                <PasswordInput
                  id="reg-pass"
                  autoComplete="new-password"
                  placeholder="Create a strong password"
                  disabled={busy}
                  {...register("password")}
                />
                {errors.password && (
                  <p className="text-xs text-red-600">{errors.password.message}</p>
                )}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="reg-confirm">Confirm Password</Label>
                <PasswordInput
                  id="reg-confirm"
                  autoComplete="new-password"
                  placeholder="Re-enter password"
                  disabled={busy}
                  {...register("confirmPassword")}
                />
                {errors.confirmPassword && (
                  <p className="text-xs text-red-600">{errors.confirmPassword.message}</p>
                )}
              </div>
            </div>

            {/* Live password checklist */}
            <div className="flex flex-wrap gap-1.5">
              {PASSWORD_RULES.map((rule) => {
                const met = rule.test(passwordVal);
                return (
                  <span
                    key={rule.label}
                    className={cn(
                      "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-colors",
                      met
                        ? "border-[#18A999]/40 bg-[#18A999]/10 text-[#0F766E]"
                        : "border-[#E5EBEF] bg-[#F7F9FA] text-[#718096]"
                    )}
                  >
                    <Check className={cn("h-3 w-3", met ? "opacity-100" : "opacity-30")} />
                    {rule.label}
                  </span>
                );
              })}
            </div>

            <label className="flex items-start gap-2.5 text-xs leading-relaxed text-[#718096] cursor-pointer">
              <input
                type="checkbox"
                className="mt-0.5 h-4 w-4 rounded border-[#E5EBEF] accent-[#18A999]"
                disabled={busy}
                {...register("termsAccepted")}
              />
              <span>
                I accept the{" "}
                <Link href="/legal/terms" className="font-semibold text-[#123B50] underline">
                  Terms and Conditions
                </Link>
                ,{" "}
                <Link href="/legal/privacy" className="font-semibold text-[#123B50] underline">
                  Privacy Policy
                </Link>
                , and authorized settlement compliance rules.
              </span>
            </label>
            {errors.termsAccepted && (
              <p className="text-xs text-red-600">{errors.termsAccepted.message}</p>
            )}

            {serverError && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                {serverError}
              </div>
            )}

            <Button
              type="submit"
              variant="accent"
              className="w-full"
              size="lg"
              disabled={busy}
            >
              {busy ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <ArrowRight className="h-4 w-4" />
              )}
              <span>
                {redirecting
                  ? "Opening your dashboard..."
                  : isSubmitting
                    ? "Creating account..."
                    : "Create Account"}
              </span>
            </Button>
          </form>

          <div className="mt-6 border-t border-[#E5EBEF] pt-5 text-center text-sm text-[#718096]">
            Already registered?{" "}
            <Link href="/login" className="font-semibold text-[#123B50] hover:underline">
              Sign In
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
