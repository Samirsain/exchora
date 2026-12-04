import { RequestStatus } from "@prisma/client";

export const REQUEST_STATUS_LABELS: Record<RequestStatus, string> = {
  DRAFT: "Draft",
  SUBMITTED: "Submitted",
  AWAITING_USD_PAYMENT: "Awaiting USD Payment",
  PAYMENT_SUBMITTED: "Payment Submitted",
  UNDER_VERIFICATION: "Under Verification",
  PAYMENT_VERIFIED: "Payment Verified",
  PROCESSING_INR_PAYOUT: "Processing INR Payout",
  COMPLETED: "Completed",
  REJECTED: "Rejected",
  CANCELLED: "Cancelled",
  REFUND_PENDING: "Refund Pending",
  REFUNDED: "Refunded",
};

export const ALLOWED_ADMIN_TRANSITIONS: Record<RequestStatus, RequestStatus[]> = {
  DRAFT: ["SUBMITTED", "AWAITING_USD_PAYMENT", "CANCELLED"],
  SUBMITTED: ["AWAITING_USD_PAYMENT", "UNDER_VERIFICATION", "REJECTED", "CANCELLED"],
  AWAITING_USD_PAYMENT: ["PAYMENT_SUBMITTED", "UNDER_VERIFICATION", "REJECTED", "CANCELLED"],
  PAYMENT_SUBMITTED: ["UNDER_VERIFICATION", "PAYMENT_VERIFIED", "REJECTED", "REFUND_PENDING"],
  UNDER_VERIFICATION: ["PAYMENT_VERIFIED", "AWAITING_USD_PAYMENT", "REJECTED", "REFUND_PENDING"],
  PAYMENT_VERIFIED: ["PROCESSING_INR_PAYOUT", "COMPLETED", "REFUND_PENDING"],
  PROCESSING_INR_PAYOUT: ["COMPLETED", "REFUND_PENDING"],
  COMPLETED: [],
  REJECTED: ["REFUND_PENDING"],
  CANCELLED: [],
  REFUND_PENDING: ["REFUNDED"],
  REFUNDED: [],
};

export function canTransitionStatus(
  fromStatus: RequestStatus,
  toStatus: RequestStatus
): boolean {
  if (fromStatus === toStatus) return true;
  return ALLOWED_ADMIN_TRANSITIONS[fromStatus]?.includes(toStatus) ?? false;
}

export function canCustomerCancel(status: RequestStatus): boolean {
  return status === "DRAFT" || status === "SUBMITTED" || status === "AWAITING_USD_PAYMENT";
}

