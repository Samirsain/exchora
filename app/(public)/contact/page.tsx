"use client";

import { useState } from "react";
import { Mail, Phone, Clock } from "lucide-react";
import { Card } from "@astryxdesign/core/Card";
import { Stack, HStack } from "@astryxdesign/core/Stack";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { Badge } from "@astryxdesign/core/Badge";
import { TextInput } from "@astryxdesign/core/TextInput";
import { TextArea } from "@astryxdesign/core/TextArea";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { useBrand } from "@/components/brand/BrandContext";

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
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
      <div className="mb-10 max-w-2xl space-y-3">
        <div>
          <Badge variant="teal" label="Support Desk" />
        </div>
        <Heading level={1}>Contact Exchora Operations</Heading>
        <Text color="secondary" size="lg" display="block">
          Have a question about an exchange request, payment verification, or beneficiary
          setup? Reach out directly below.
        </Text>
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <Card padding={6} elevation="low">
            <Stack gap={5}>
              <HStack gap={3} vAlign="start">
                <Mail className="mt-0.5 h-5 w-5 shrink-0 text-[#18A999]" />
                <Stack gap={0.5}>
                  <Text type="label" size="xsm" color="secondary">
                    EMAIL
                  </Text>
                  <Text weight="semibold">{brand.supportEmail}</Text>
                </Stack>
              </HStack>

              <HStack gap={3} vAlign="start">
                <Phone className="mt-0.5 h-5 w-5 shrink-0 text-[#18A999]" />
                <Stack gap={0.5}>
                  <Text type="label" size="xsm" color="secondary">
                    PHONE
                  </Text>
                  <Text weight="semibold">{brand.supportPhone}</Text>
                </Stack>
              </HStack>

              <HStack gap={3} vAlign="start">
                <Clock className="mt-0.5 h-5 w-5 shrink-0 text-[#18A999]" />
                <Stack gap={0.5}>
                  <Text type="label" size="xsm" color="secondary">
                    OPERATING HOURS
                  </Text>
                  <Text weight="semibold">{brand.supportHours}</Text>
                </Stack>
              </HStack>
            </Stack>
          </Card>
        </div>

        <div className="lg:col-span-7">
          <Card padding={6} elevation="low">
            <Stack gap={5}>
              <Stack gap={1}>
                <Heading level={2}>Send a Support Request</Heading>
                <Text color="secondary">
                  Include your Exchora Request ID (EXC-...) if your inquiry relates to an
                  existing transaction.
                </Text>
              </Stack>

              {submitted ? (
                <Banner
                  status="success"
                  title="Support ticket submitted"
                  description="Our operations team has received your inquiry and logged an alert in the admin desk."
                />
              ) : (
                <form onSubmit={handleSubmit}>
                  <Stack gap={4}>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <TextInput
                        label="Full Name"
                        htmlName="name"
                        isRequired
                        size="lg"
                        placeholder="Full Name"
                        value={name}
                        onChange={setName}
                      />
                      <TextInput
                        label="Email Address"
                        htmlName="email"
                        type="email"
                        inputMode="email"
                        isRequired
                        size="lg"
                        placeholder="you@example.com"
                        value={email}
                        onChange={setEmail}
                      />
                    </div>

                    <TextInput
                      label="Subject"
                      htmlName="subject"
                      isRequired
                      size="lg"
                      placeholder="Question about EXC-2026..."
                      value={subject}
                      onChange={setSubject}
                    />

                    <TextArea
                      label="Message"
                      htmlName="message"
                      isRequired
                      rows={4}
                      placeholder="Describe how we can assist you..."
                      value={message}
                      onChange={setMessage}
                    />

                    {error && <Banner status="error" title={error} />}

                    <Button
                      type="submit"
                      variant="primary"
                      size="lg"
                      isLoading={loading}
                      label={loading ? "Submitting..." : "Submit Support Request"}
                    />
                  </Stack>
                </form>
              )}
            </Stack>
          </Card>
        </div>
      </div>
    </div>
  );
}
