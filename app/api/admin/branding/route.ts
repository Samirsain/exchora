import { revalidateTag } from "next/cache";
import { prisma } from "@/lib/db/prisma";
import { requireAdmin } from "@/lib/auth/session";
import { uploadBrandAsset } from "@/lib/storage/documents";
import { getClientIp } from "@/lib/security/rate-limit";
import {
  handleApiError,
  jsonError,
  jsonOk,
  requireDatabaseOrThrow,
  requireSameOriginOrThrow,
} from "@/lib/api/http";

export async function POST(request: Request) {
  try {
    requireSameOriginOrThrow(request);
    requireDatabaseOrThrow();
    const admin = await requireAdmin();

    const formData = await request.formData();
    const file = formData.get("file");
    const slotRaw = formData.get("slot");

    if (
      slotRaw !== "logo" &&
      slotRaw !== "logo-dark" &&
      slotRaw !== "logo-light" &&
      slotRaw !== "favicon"
    ) {
      return jsonError("Invalid branding slot.", 400);
    }

    if (!(file instanceof File)) {
      return jsonError("Branding asset file is required.", 400);
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const { publicUrl } = await uploadBrandAsset({
      slot: slotRaw,
      fileName: file.name,
      mimeType: file.type,
      buffer,
    });

    const fieldUpdate =
      slotRaw === "logo"
        ? { logoUrl: publicUrl }
        : slotRaw === "logo-dark"
          ? { logoDarkUrl: publicUrl }
          : slotRaw === "logo-light"
            ? { logoLightUrl: publicUrl }
            : { faviconUrl: publicUrl };

    const settings = await prisma.$transaction(async (tx) => {
      const updated = await tx.platformSetting.upsert({
        where: { id: "default" },
        update: { ...fieldUpdate, updatedById: admin.id },
        create: { id: "default", ...fieldUpdate, updatedById: admin.id },
      });

      await tx.adminActivityLog.create({
        data: {
          adminId: admin.id,
          action: "UPDATE_BRAND_ASSET",
          entityType: "PlatformSetting",
          entityId: "default",
          ipAddress: getClientIp(request),
          metadata: { slot: slotRaw, publicUrl },
        },
      });
      return updated;
    });

    revalidateTag("brand-settings", { expire: 0 });
    return jsonOk({ publicUrl, settings }, 201);
  } catch (err) {
    return handleApiError(err);
  }
}

