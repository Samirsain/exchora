"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ShieldCheck, Lock } from "lucide-react";
import { loginSchema } from "@/lib/validations/schemas";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { z } from "zod";

type LoginFormValues = z.input<typeof loginSchema>;

export default function LoginPage() {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);
  const [needsTotp, setNeedsTotp] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { rememberMe: false },
  });

  async function onSubmit(values: LoginFormValues) {
    setServerError(null);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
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

      const params = new URLSearchParams(window.location.search);
      const redirect = params.get("redirect");
      router.push(redirect || json.data.redirectTo || "/dashboard");
      router.refresh();
    } catch {
      setServerError("Network error while signing in.");
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F7F9FA] px-4 py-12">
      <Link href="/" className="mb-8">
        <BrandLogo variant="primary" size="lg" priority />
      </Link>

      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="text-2xl">Welcome back</CardTitle>
          <CardDescription>
            Sign in to access your Exchora exchange dashboard and transaction status.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="login-email">Email Address</Label>
              <Input
                id="login-email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                {...register("email")}
              />
              {errors.email && (
                <p className="text-xs text-red-600">{errors.email.message}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="login-password">Password</Label>
                <Link
                  href="/forgot-password"
                  className="text-xs font-semibold text-[#18A999] hover:underline"
                >
                  Forgot password?
                </Link>
              </div>
              <Input
                id="login-password"
                type="password"
                autoComplete="current-password"
                placeholder="••••••••"
                {...register("password")}
              />
              {errors.password && (
                <p className="text-xs text-red-600">{errors.password.message}</p>
              )}
            </div>

            {needsTotp && (
              <div className="space-y-1.5 rounded-xl border border-[#18A999]/30 bg-[#18A999]/5 p-3">
                <Label htmlFor="login-totp">Two-Factor Code (6 digits or backup)</Label>
                <Input
                  id="login-totp"
                  placeholder="123456"
                  {...register("totpCode")}
                />
              </div>
            )}

            <label className="flex items-center gap-2 text-sm text-[#718096] cursor-pointer">
              <input
                type="checkbox"
                className="h-4 w-4 rounded border-[#E5EBEF] accent-[#18A999]"
                {...register("rememberMe")}
              />
              <span>Remember my session for 30 days</span>
            </label>

            {serverError && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                {serverError}
              </div>
            )}

            <Button type="submit" className="w-full" size="lg" disabled={isSubmitting}>
              <Lock className="h-4 w-4" />
              {isSubmitting ? "Signing in..." : "Sign In"}
            </Button>
          </form>

          <div className="mt-6 border-t border-[#E5EBEF] pt-5 text-center text-sm text-[#718096]">
            Don&apos;t have an account?{" "}
            <Link href="/register" className="font-semibold text-[#123B50] hover:underline">
              Create Account
            </Link>
          </div>
          <div className="mt-3 flex items-center justify-center gap-1.5 text-xs text-[#718096]">
            <ShieldCheck className="h-3.5 w-3.5 text-[#18A999]" />
            <Link href="/admin/login" className="hover:text-[#123B50]">
              Administrator Portal Login
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

