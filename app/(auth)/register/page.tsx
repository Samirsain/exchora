"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowRight } from "lucide-react";
import { registerSchema } from "@/lib/validations/schemas";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { z } from "zod";

type RegisterFormValues = z.input<typeof registerSchema>;

export default function RegisterPage() {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
  });

  async function onSubmit(values: RegisterFormValues) {
    setServerError(null);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setServerError(json.error || "Unable to create account.");
        return;
      }
      router.push("/dashboard");
      router.refresh();
    } catch {
      setServerError("Network error while creating your account.");
    }
  }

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
                placeholder="Aarav Mehta"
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
                  placeholder="you@example.com"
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
                  placeholder="+919876543210"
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
                <Input
                  id="reg-pass"
                  type="password"
                  placeholder="Min 8 chars + symbol"
                  {...register("password")}
                />
                {errors.password && (
                  <p className="text-xs text-red-600">{errors.password.message}</p>
                )}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="reg-confirm">Confirm Password</Label>
                <Input
                  id="reg-confirm"
                  type="password"
                  placeholder="Re-enter password"
                  {...register("confirmPassword")}
                />
                {errors.confirmPassword && (
                  <p className="text-xs text-red-600">{errors.confirmPassword.message}</p>
                )}
              </div>
            </div>

            <label className="flex items-start gap-2.5 text-xs leading-relaxed text-[#718096] cursor-pointer">
              <input
                type="checkbox"
                className="mt-0.5 h-4 w-4 rounded border-[#E5EBEF] accent-[#18A999]"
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
              disabled={isSubmitting}
            >
              <span>{isSubmitting ? "Creating account..." : "Create Account"}</span>
              <ArrowRight className="h-4 w-4" />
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

