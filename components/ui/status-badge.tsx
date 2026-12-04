import { Badge } from "@/components/ui/badge";
import { REQUEST_STATUS_LABELS } from "@/lib/auth/permissions";
import type { RequestStatus } from "@prisma/client";

const REQUEST_STATUS_VARIANT: Record<
  RequestStatus,
  "slate" | "blue" | "amber" | "teal" | "emerald" | "red" | "navy"
> = {
  DRAFT: "slate",
  SUBMITTED: "blue",
  AWAITING_USD_PAYMENT: "amber",
  PAYMENT_SUBMITTED: "blue",
  UNDER_VERIFICATION: "amber",
  PAYMENT_VERIFIED: "teal",
  PROCESSING_INR_PAYOUT: "navy",
  COMPLETED: "emerald",
  REJECTED: "red",
  CANCELLED: "slate",
  REFUND_PENDING: "amber",
  REFUNDED: "slate",
};

export function RequestStatusBadge({ status }: { status: RequestStatus }) {
  return (
    <Badge variant={REQUEST_STATUS_VARIANT[status]}>
      {REQUEST_STATUS_LABELS[status]}
    </Badge>
  );
}

export function GenericStatusBadge({ status }: { status: string }) {
  const variant =
    status === "VERIFIED" || status === "COMPLETED" || status === "ACTIVE" || status === "KYC_VERIFIED"
      ? "emerald"
      : status === "REJECTED" || status === "FAILED" || status === "SUSPENDED" || status === "KYC_REJECTED"
        ? "red"
        : status === "PROCESSING" || status === "UNDER_VERIFICATION" || status === "SUBMITTED" || status === "KYC_PENDING"
          ? "amber"
          : "slate";
  return <Badge variant={variant}>{status.replace(/_/g, " ")}</Badge>;
}

