"use client";

import { useState } from "react";
import { Mail, Phone, Clock, CheckCircle2 } from "lucide-react";
import { useBrand } from "@/components/brand/BrandContext";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export default function ContactPage() {
  const brand = useBrand();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/support", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, subject, message }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setError(json.error || "Unable to send support message.");
      } else {
        setSubmitted(true);
        setName("");
        setEmail("");
        setSubject("");
        setMessage("");
      }
    } catch {
      setError("Network error submitting your inquiry.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="mb-10 max-w-2xl">
        <Badge variant="teal">Support Desk</Badge>
        <h1 className="mt-3 font-[family-name:var(--font-jakarta)] text-4xl font-extrabold tracking-tight text-[#123B50]">
          Contact Exchora Operations
        </h1>
        <p className="mt-3 text-base text-[#718096]">
          Have a question about an exchange request, payment verification, or beneficiary
          setup? Reach out directly below.
        </p>
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-5">
          <Card>
            <CardContent className="space-y-5 p-6">
              <div className="flex items-start gap-3">
                <Mail className="mt-0.5 h-5 w-5 text-[#18A999]" />
                <div>
                  <p className="text-xs font-bold uppercase text-[#718096]">Email</p>
                  <p className="text-sm font-semibold text-[#123B50]">{brand.supportEmail}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Phone className="mt-0.5 h-5 w-5 text-[#18A999]" />
                <div>
                  <p className="text-xs font-bold uppercase text-[#718096]">Phone</p>
                  <p className="text-sm font-semibold text-[#123B50]">{brand.supportPhone}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Clock className="mt-0.5 h-5 w-5 text-[#18A999]" />
                <div>
                  <p className="text-xs font-bold uppercase text-[#718096]">Operating Hours</p>
                  <p className="text-sm font-semibold text-[#123B50]">{brand.supportHours}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="lg:col-span-7">
          <Card>
            <CardHeader>
              <CardTitle>Send a Support Request</CardTitle>
              <CardDescription>
                Include your Exchora Request ID (EXC-...) if your inquiry relates to an
                existing transaction.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {submitted ? (
                <div className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-5 text-sm text-emerald-900">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                  <div>
                    <p className="font-bold">Support ticket submitted</p>
                    <p className="mt-1 text-emerald-800">
                      Our operations team has received your inquiry and logged an alert in the
                      admin desk.
                    </p>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="c-name">Full Name</Label>
                      <Input
                        id="c-name"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Aarav Mehta"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="c-email">Email Address</Label>
                      <Input
                        id="c-email"
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                      />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="c-subject">Subject</Label>
                    <Input
                      id="c-subject"
                      required
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                      placeholder="Question about EXC-2026..."
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="c-msg">Message</Label>
                    <Textarea
                      id="c-msg"
                      required
                      minLength={10}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Describe how we can assist you..."
                    />
                  </div>
                  {error && (
                    <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                      {error}
                    </p>
                  )}
                  <Button type="submit" variant="accent" disabled={loading}>
                    {loading ? "Submitting..." : "Submit Support Request"}
                  </Button>
                </form>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

