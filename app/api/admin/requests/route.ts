import { prisma } from "@/lib/db/prisma";
import { requireAdmin } from "@/lib/auth/session";
import { adminRequestUpdateSchema } from "@/lib/validations/schemas";
import { canTransitionStatus, REQUEST_STATUS_LABELS } from "@/lib/auth/permissions";
import { createNotification } from "@/lib/notifications/service";
import { getClientIp } from "@/lib/security/rate-limit";
import {
  handleApiError,
  jsonError,
  jsonOk,
  requireDatabaseOrThrow,
  requireSameOriginOrThrow,
} from "@/lib/api/http";
import { z } from "zod";

export async function GET(request: Request) {
  try {
    requireDatabaseOrThrow();
    await requireAdmin();

    const url = new URL(request.url);
    const status = url.searchParams.get("status");
    const search = url.searchParams.get("q")?.trim();

    const where: Record<string, unknown> = {};
    if (status && status !== "ALL") {
      where.status = status;
    }
    if (search) {
      where.OR = [
        { referenceCode: { contains: search, mode: "insensitive" } },
        { user: { name: { contains: search, mode: "insensitive" } } },
        { user: { email: { contains: search, mode: "insensitive" } } },
      ];
    }

    const requests = await prisma.exchangeRequest.findMany({
      where,
      orderBy: { createdAt: "desc" },
      include: {
        user: { select: { id: true, name: true, email: true, phone: true, verificationStatus: true } },
        payments: { orderBy: { createdAt: "desc" }, take: 1 },
        payouts: { orderBy: { createdAt: "desc" }, take: 1 },
        refunds: { orderBy: { createdAt: "desc" }, take: 1 },
      },
      take: 100,
    });

    return jsonOk({ requests });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(request: Request) {
  try {
    requireSameOriginOrThrow(request);
    requireDatabaseOrThrow();
    const admin = await requireAdmin();

    const body = await request.json();
    const requestId = z.string().cuid().parse(body.requestId);
    const input = adminRequestUpdateSchema.parse(body);

    const existing = await prisma.exchangeRequest.findUnique({
      where: { id: requestId },
      include: { user: { select: { id: true, email: true, name: true } } },
    });

    if (!existing) {
      return jsonError("Exchange request not found.", 404);
    }

    if (!canTransitionStatus(existing.status, input.status)) {
      return jsonError(
        `Invalid status transition from ${existing.status} to ${input.status}.`,
        400
      );
    }

    if (input.status === "COMPLETED") {
      if (existing.paymentStatus !== "VERIFIED") {
        return jsonError(
          "Cannot mark request Completed until USD payment is independently verified.",
          400
        );
      }
      if (existing.payoutStatus !== "COMPLETED") {
        return jsonError(
          "Cannot mark request Completed until INR payout confirmation is recorded.",
          400
        );
      }
    }

    const updated = await prisma.$transaction(async (tx) => {
      const req = await tx.exchangeRequest.update({
        where: { id: requestId },
        data: {
          status: input.status,
          adminNoteVisible:
            input.adminNoteVisible !== undefined
              ? input.adminNoteVisible
              : existing.adminNoteVisible,
          internalNote:
            input.internalNote !== undefined
              ? input.internalNote
              : existing.internalNote,
          paymentInstructions:
            input.paymentInstructions !== undefined
              ? input.paymentInstructions
              : existing.paymentInstructions,
        },
      });

      await tx.transactionHistory.create({
        data: {
          exchangeRequestId: requestId,
          oldStatus: existing.status,
          newStatus: input.status,
          changedById: admin.id,
          changedByRole: "ADMIN",
          note:
            input.note ||
            `Status updated to ${REQUEST_STATUS_LABELS[input.status]}.`,
          visibleToCustomer: true,
        },
      });

      await tx.adminActivityLog.create({
        data: {
          adminId: admin.id,
          action: "UPDATE_REQUEST_STATUS",
          entityType: "ExchangeRequest",
          entityId: requestId,
          ipAddress: getClientIp(request),
          metadata: {
            referenceCode: existing.referenceCode,
            oldStatus: existing.status,
            newStatus: input.status,
          },
        },
      });

      return req;
    });

    if (existing.status !== input.status) {
      await createNotification({
        userId: existing.user.id,
        email: existing.user.email,
        title: `Request ${existing.referenceCode}: ${REQUEST_STATUS_LABELS[input.status]}`,
        message:
          input.adminNoteVisible ||
          input.note ||
          `Your exchange request status is now ${REQUEST_STATUS_LABELS[input.status]}.`,
        type: input.status === "REJECTED" ? "EXCHANGE" : "EXCHANGE",
        relatedRequestId: existing.id,
      });
    }

    return jsonOk({ request: updated });
  } catch (err) {
    return handleApiError(err);
  }
}

