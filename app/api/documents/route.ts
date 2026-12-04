import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth/session";
import { getPrivateDocumentUrl, readLocalPrivateDocument } from "@/lib/storage/documents";
import { handleApiError, jsonError } from "@/lib/api/http";

export async function GET(request: Request) {
  try {
    const session = await requireAuth();
    const url = new URL(request.url);
    const storagePath = url.searchParams.get("path") || "";

    if (!storagePath) {
      return jsonError("Document path is required.", 400);
    }

    // Verify ownership from storagePath structure `<scheme>://<folder>/<userId>/<filename>`
    const normalized = storagePath.replace(/^local:\/\//, "").replace(/^supabase:\/\/[^/]+\//, "");
    const parts = normalized.split("/");
    const ownerId = parts[1];

    if (session.role !== "ADMIN" && ownerId !== session.id) {
      return jsonError("Forbidden", 403, "FORBIDDEN");
    }

    if (storagePath.startsWith("supabase://")) {
      const signed = await getPrivateDocumentUrl(storagePath);
      if (!signed) {
        return jsonError("Unable to generate signed document URL.", 404);
      }
      return NextResponse.redirect(signed);
    }

    const buf = await readLocalPrivateDocument(storagePath);
    if (!buf) {
      return jsonError("Document not found.", 404);
    }

    const ext = normalized.split(".").pop()?.toLowerCase();
    const contentType =
      ext === "pdf"
        ? "application/pdf"
        : ext === "png"
          ? "image/png"
          : ext === "webp"
            ? "image/webp"
            : "image/jpeg";

    return new NextResponse(new Uint8Array(buf), {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}

