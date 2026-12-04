import crypto from "node:crypto";
import { prisma } from "@/lib/db/prisma";
import { requireAdmin } from "@/lib/auth/session";
import { processPayoutSchema } from "@/lib/validations/schemas";
import { createNotification } from "@/lib/notifications/service";
import { getClientIp } from "@/lib/security/rate-limit";
import {
  handleApiError,
  jsonError,
  jsonOk,
  requireDatabaseOrThrow,
  requireSameOriginOrThrow,
} from "@/lib/api/http";

export async function GET() {
  try {
    requireDatabaseOrThrow();
    await requireAdmin();

    const [payouts, pendingQueue] = await Promise.all([
      prisma.payout.findMany({
        orderBy: { createdAt: "desc" },
        include: {
          exchangeRequest: {
            select: {
              id: true,
              referenceCode: true,
              usdAmount: true,
              netInr: true,
              status: true,
              paymentStatus: true,
              beneficiarySnapshot: true,
              user: { select: { id: true, name: true, email: true } },
            },
          },
          processedBy: { select: { id: true, name: true } },
        },
        take: 100,
      }),
      prisma.exchangeRequest.findMany({
        where: {
          paymentStatus: "VERIFIED",
          payoutStatus: { in: ["NOT_STARTED", "PENDING", "PROCESSING"] },
        },
        orderBy: { createdAt: "asc" },
        select: {
          id: true,
          referenceCode: true,
          netInr: true,
          usdAmount: true,
          status: true,
          payoutStatus: true,
          beneficiarySnapshot: true,
          user: { select: { id: true, name: true, email: true } },
        },
      }),
    ]);

    return jsonOk({ payouts, pendingQueue });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(request: Request) {
  try {
    requireSameOriginOrThrow(request);
    requireDatabaseOrThrow();
    const admin = await requireAdmin();

    const body = await request.json();
    const input = processPayoutSchema.parse(body);

    if (input.idempotencyKey) {
      const existing = await prisma.payout.findUnique({
        where: { idempotencyKey: input.idempotencyKey },
      });
      if (existing) {
        return jsonOk({ payout: existing });
      }
    }

    const reqRecord = await prisma.exchangeRequest.findUnique({
      where: { id: input.exchangeRequestId },
      include: { user: { select: { id: true, email: true, name: true } } },
    });

    if (!reqRecord) {
      return jsonError("Exchange request not found.", 404);
    }

    if (reqRecord.paymentStatus !== "VERIFIED") {
      return jsonError(
        "INR payout cannot be processed before USD payment is verified.",
        400
      );
    }

    if (input.status === "COMPLETED" && !input.payoutReference) {
      return jsonError(
        "A payout transaction reference (UTR/bank reference) is required to mark payout Completed.",
        400
      );
    }

    const receiptNumber =
      input.status === "COMPLETED"
        ? `RCP-${new Date().toISOString().slice(0, 10).replace(/-/g, "")}-${crypto
            .randomBytes(2)
            .toString("hex")
            .toUpperCase()}`
        : null;

    const nextReqStatus =
      input.status === "COMPLETED" ? "COMPLETED" : "PROCESSING_INR_PAYOUT";

    const result = await prisma.$transaction(async (tx) => {
      const payout = await tx.payout.create({
        data: {
          exchangeRequestId: reqRecord.id,
          payoutProvider: input.payoutProvider,
          payoutReference: input.payoutReference || null,
          amount: reqRecord.netInr,
          status: input.status,
          receiptNumber,
          notes: input.notes || null,
          idempotencyKey: input.idempotencyKey || null,
          processedById: admin.id,
          processedAt: input.status === "COMPLETED" ? new Date() : null,
        },
      });

      const updatedReq = await tx.exchangeRequest.update({
        where: { id: reqRecord.id },
        data: {
          payoutStatus: input.status,
          status: nextReqStatus,
          adminNoteVisible:
            input.status === "COMPLETED"
              ? `INR ₹${reqRecord.netInr.toFixed(2)} payout completed via ${input.payoutProvider} (Ref: ${input.payoutReference}).`
              : `INR payout initiated via ${input.payoutProvider}.`,
        },
      });

      await tx.transactionHistory.create({
        data: {
          exchangeRequestId: reqRecord.id,
          oldStatus: reqRecord.status,
          newStatus: nextReqStatus,
          changedById: admin.id,
          changedByRole: "ADMIN",
          note:
            input.status === "COMPLETED"
              ? `INR payout completed (Ref: ${input.payoutReference}, Receipt: ${receiptNumber}).`
              : `INR payout ${input.status.toLowerCase()} via ${input.payoutProvider}.`,
          visibleToCustomer: true,
        },
      });

      await tx.adminActivityLog.create({
        data: {
          adminId: admin.id,
          action: input.status === "COMPLETED" ? "COMPLETE_PAYOUT" : "UPDATE_PAYOUT",
          entityType: "Payout",
          entityId: payout.id,
          ipAddress: getClientIp(request),
          metadata: {
            referenceCode: reqRecord.referenceCode,
            payoutProvider: input.payoutProvider,
            payoutReference: input.payoutReference,
            amountInr: reqRecord.netInr.toFixed(2),
            status: input.status,
          },
        },
      });

      return { payout, request: updatedReq };
    });

    await createNotification({
      userId: reqRecord.user.id,
      email: reqRecord.user.email,
      title:
        input.status === "COMPLETED"
          ? `Exchange Completed — ${reqRecord.referenceCode}`
          : `Payout Initiated — ${reqRecord.referenceCode}`,
      message:
        input.status === "COMPLETED"
          ? `Your INR payout of ₹${reqRecord.netInr.toFixed(2)} has been completed (Ref: ${input.payoutReference}). Receipt is available in your dashboard.`
          : `Your INR payout of ₹${reqRecord.netInr.toFixed(2)} via ${input.payoutProvider} is currently ${input.status.toLowerCase()}.`,
      type: "PAYOUT",
      relatedRequestId: reqRecord.id,
    });

    return jsonOk(result, 201);
  } catch (err) {
    return handleApiError(err);
  }
}

