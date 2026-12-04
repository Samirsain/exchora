import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { requireAuth } from "@/lib/auth/session";
import { canCustomerCancel } from "@/lib/auth/permissions";
import { getPrivateDocumentUrl } from "@/lib/storage/documents";
import {
  handleApiError,
  jsonError,
  jsonOk,
  requireDatabaseOrThrow,
  requireSameOriginOrThrow,
} from "@/lib/api/http";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    requireDatabaseOrThrow();
    const session = await requireAuth();
    const { id } = await params;

    const record = await prisma.exchangeRequest.findUnique({
      where: { id },
      include: {
        payments: { orderBy: { createdAt: "desc" } },
        payouts: { orderBy: { createdAt: "desc" } },
        refunds: { orderBy: { createdAt: "desc" } },
        history: {
          where: session.role === "ADMIN" ? undefined : { visibleToCustomer: true },
          orderBy: { createdAt: "asc" },
        },
        user: {
          select: { id: true, name: true, email: true, phone: true, verificationStatus: true },
        },
      },
    });

    if (!record) {
      return jsonError("Exchange request not found.", 404);
    }

    if (session.role !== "ADMIN" && record.userId !== session.id) {
      return jsonError("Forbidden", 403, "FORBIDDEN");
    }

    const paymentsWithUrls = await Promise.all(
      record.payments.map(async (p) => ({
        ...p,
        proofSignedUrl: p.proofUrl ? await getPrivateDocumentUrl(p.proofUrl) : null,
      }))
    );

    const safeRecord =
      session.role === "ADMIN"
        ? { ...record, payments: paymentsWithUrls }
        : { ...record, internalNote: undefined, payments: paymentsWithUrls };

    return jsonOk({ request: safeRecord });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    requireSameOriginOrThrow(request);
    requireDatabaseOrThrow();
    const session = await requireAuth();
    const { id } = await params;

    const body = await request.json();
    const action = z.enum(["CANCEL", "SUBMIT_DRAFT"]).parse(body.action);

    const existing = await prisma.exchangeRequest.findUnique({
      where: { id },
    });

    if (!existing) {
      return jsonError("Exchange request not found.", 404);
    }

    if (existing.userId !== session.id && session.role !== "ADMIN") {
      return jsonError("Forbidden", 403, "FORBIDDEN");
    }

    if (action === "SUBMIT_DRAFT") {
      if (existing.status !== "DRAFT") {
        return jsonError("Only draft requests can be submitted.", 400);
      }
      const updated = await prisma.$transaction(async (tx) => {
        const req = await tx.exchangeRequest.update({
          where: { id },
          data: { status: "AWAITING_USD_PAYMENT" },
        });
        await tx.transactionHistory.create({
          data: {
            exchangeRequestId: id,
            oldStatus: "DRAFT",
            newStatus: "AWAITING_USD_PAYMENT",
            changedById: session.id,
            changedByRole: session.role,
            note: "Draft submitted for USD payment.",
            visibleToCustomer: true,
          },
        });
        return req;
      });
      return jsonOk({ request: updated });
    }

    // CANCEL
    if (!canCustomerCancel(existing.status)) {
      return jsonError(
        `Request cannot be cancelled once in ${existing.status.replace(/_/g, " ")} status.`,
        400
      );
    }

    const updated = await prisma.$transaction(async (tx) => {
      const req = await tx.exchangeRequest.update({
        where: { id },
        data: { status: "CANCELLED" },
      });
      await tx.transactionHistory.create({
        data: {
          exchangeRequestId: id,
          oldStatus: existing.status,
          newStatus: "CANCELLED",
          changedById: session.id,
          changedByRole: session.role,
          note: "Cancelled by customer prior to settlement.",
          visibleToCustomer: true,
        },
      });
      return req;
    });

    return jsonOk({ request: updated });
  } catch (err) {
    return handleApiError(err);
  }
}

