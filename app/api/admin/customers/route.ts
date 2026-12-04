import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { requireAdmin } from "@/lib/auth/session";
import { adminCustomerActionSchema } from "@/lib/validations/schemas";
import { getPrivateDocumentUrl } from "@/lib/storage/documents";
import { createNotification } from "@/lib/notifications/service";
import { getClientIp } from "@/lib/security/rate-limit";
import {
  handleApiError,
  jsonError,
  jsonOk,
  requireDatabaseOrThrow,
  requireSameOriginOrThrow,
} from "@/lib/api/http";

export async function GET(request: Request) {
  try {
    requireDatabaseOrThrow();
    await requireAdmin();

    const url = new URL(request.url);
    const q = url.searchParams.get("q")?.trim();
    const from = url.searchParams.get("from");
    const to = url.searchParams.get("to");

    const where: Record<string, unknown> = { role: "CUSTOMER" };
    if (q) {
      where.OR = [
        { name: { contains: q, mode: "insensitive" } },
        { email: { contains: q, mode: "insensitive" } },
        { phone: { contains: q, mode: "insensitive" } },
      ];
    }
    if (from || to) {
      where.createdAt = {
        ...(from ? { gte: new Date(from) } : {}),
        ...(to ? { lte: new Date(to) } : {}),
      };
    }

    const customers = await prisma.user.findMany({
      where,
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        verificationStatus: true,
        accountStatus: true,
        restrictionsNote: true,
        lastLoginAt: true,
        createdAt: true,
        _count: { select: { exchangeRequests: true } },
        kycRecords: {
          orderBy: { submittedAt: "desc" },
          take: 2,
          select: {
            id: true,
            documentType: true,
            documentNumberLast4: true,
            documentStoragePath: true,
            status: true,
            reviewNote: true,
            submittedAt: true,
          },
        },
        exchangeRequests: {
          orderBy: { createdAt: "desc" },
          take: 5,
          select: {
            id: true,
            referenceCode: true,
            usdAmount: true,
            netInr: true,
            status: true,
            createdAt: true,
          },
        },
      },
      take: 100,
    });

    const enriched = await Promise.all(
      customers.map(async (c) => ({
        ...c,
        kycRecords: await Promise.all(
          c.kycRecords.map(async (k) => ({
            ...k,
            documentSignedUrl: await getPrivateDocumentUrl(k.documentStoragePath),
          }))
        ),
      }))
    );

    return jsonOk({ customers: enriched });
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
    const customerId = z.string().cuid().parse(body.customerId);
    const input = adminCustomerActionSchema.parse(body);

    const customer = await prisma.user.findUnique({
      where: { id: customerId },
      select: { id: true, email: true, role: true },
    });
    if (!customer || customer.role !== "CUSTOMER") {
      return jsonError("Customer not found.", 404);
    }

    const updated = await prisma.$transaction(async (tx) => {
      const user = await tx.user.update({
        where: { id: customerId },
        data: {
          accountStatus: input.accountStatus,
          verificationStatus: input.verificationStatus,
          restrictionsNote: input.restrictionsNote,
        },
        select: {
          id: true,
          name: true,
          email: true,
          accountStatus: true,
          verificationStatus: true,
          restrictionsNote: true,
        },
      });

      if (input.accountStatus === "SUSPENDED") {
        await tx.userSession.updateMany({
          where: { userId: customerId, revokedAt: null },
          data: { revokedAt: new Date() },
        });
      }

      if (input.kycRecordId && input.verificationStatus) {
        await tx.kycRecord.update({
          where: { id: input.kycRecordId },
          data: {
            status: input.verificationStatus,
            reviewerId: admin.id,
            reviewNote: input.kycReviewNote || null,
            reviewedAt: new Date(),
          },
        });
      }

      await tx.adminActivityLog.create({
        data: {
          adminId: admin.id,
          action: "UPDATE_CUSTOMER_ACCOUNT",
          entityType: "User",
          entityId: customerId,
          ipAddress: getClientIp(request),
          metadata: {
            accountStatus: input.accountStatus,
            verificationStatus: input.verificationStatus,
            restrictionsNote: input.restrictionsNote,
          },
        },
      });

      return user;
    });

    await createNotification({
      userId: customer.id,
      email: customer.email,
      title: "Account Status Updated",
      message: `Your account status is ${updated.accountStatus} and verification status is ${updated.verificationStatus.replace(/_/g, " ")}.`,
      type: "ACCOUNT",
    });

    return jsonOk({ customer: updated });
  } catch (err) {
    return handleApiError(err);
  }
}

