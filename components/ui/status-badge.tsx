"use client";

import { HStack } from "@astryxdesign/core/Stack";
import { StatusDot, type StatusDotVariant } from "@astryxdesign/core/StatusDot";
import { Text } from "@astryxdesign/core/Text";
import { REQUEST_STATUS_LABELS } from "@/lib/auth/permissions";
import type { RequestStatus } from "@prisma/client";

const REQUEST_STATUS_DOT: Record<
  RequestStatus,
  { variant: StatusDotVariant; pulsing?: boolean }
> = {
  DRAFT: { variant: "neutral" },
  SUBMITTED: { variant: "accent" },
  AWAITING_USD_PAYMENT: { variant: "warning", pulsing: true },
  PAYMENT_SUBMITTED: { variant: "accent" },
  UNDER_VERIFICATION: { variant: "warning", pulsing: true },
  PAYMENT_VERIFIED: { variant: "accent" },
  PROCESSING_INR_PAYOUT: { variant: "accent", pulsing: true },
  COMPLETED: { variant: "success" },
  REJECTED: { variant: "error" },
  CANCELLED: { variant: "neutral" },
  REFUND_PENDING: { variant: "warning", pulsing: true },
  REFUNDED: { variant: "neutral" },
};

export function RequestStatusBadge({ status }: { status: RequestStatus }) {
  const cfg = REQUEST_STATUS_DOT[status];
  const label = REQUEST_STATUS_LABELS[status];
  return (
    <span className="inline-flex items-center rounded-full border border-[#E5EBEF] bg-white px-2.5 py-1">
      <HStack gap={1.5} vAlign="center">
        <StatusDot variant={cfg.variant} label={label} isPulsing={cfg.pulsing} />
        <Text type="supporting" weight="semibold" size="xsm" color="primary">
          {label}
        </Text>
      </HStack>
    </span>
  );
}

export function GenericStatusBadge({ status }: { status: string }) {
  const label = status.replace(/_/g, " ");
  const variant: StatusDotVariant =
    status === "VERIFIED" ||
    status === "COMPLETED" ||
    status === "ACTIVE" ||
    status === "EMAIL_VERIFIED" ||
    status === "RESOLVED"
      ? "success"
      : status === "REJECTED" || status === "FAILED" || status === "SUSPENDED"
        ? "error"
        : status === "PROCESSING" ||
            status === "UNDER_VERIFICATION" ||
            status === "SUBMITTED" ||
            status === "IN_PROGRESS" ||
            status === "RESTRICTED"
          ? "warning"
          : "neutral";

  const isPulsing =
    status === "PROCESSING" ||
    status === "UNDER_VERIFICATION" ||
    status === "IN_PROGRESS";

  return (
    <span className="inline-flex items-center rounded-full border border-[#E5EBEF] bg-white px-2.5 py-1">
      <HStack gap={1.5} vAlign="center">
        <StatusDot variant={variant} label={label} isPulsing={isPulsing} />
        <Text type="supporting" weight="semibold" size="xsm" color="primary">
          {label}
        </Text>
      </HStack>
    </span>
  );
}
