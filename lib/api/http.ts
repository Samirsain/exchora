import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { isDatabaseConfigured } from "@/lib/db/prisma";
import { assertSameOrigin } from "@/lib/security/rate-limit";

export function jsonOk<T>(data: T, status = 200) {
  return NextResponse.json({ ok: true, data }, { status });
}

export function jsonError(message: string, status = 400, code?: string) {
  return NextResponse.json(
    { ok: false, error: message, code: code ?? "BAD_REQUEST" },
    { status }
  );
}

export function requireSameOriginOrThrow(request: Request) {
  if (!assertSameOrigin(request)) {
    throw new Error("CSRF_ORIGIN_MISMATCH");
  }
}

export function requireDatabaseOrThrow() {
  if (!isDatabaseConfigured()) {
    throw new Error("DATABASE_NOT_CONFIGURED");
  }
}

export function handleApiError(err: unknown) {
  if (err instanceof ZodError) {
    const firstIssue = err.issues[0];
    return jsonError(firstIssue?.message || "Invalid request payload.", 400, "VALIDATION_ERROR");
  }

  if (err instanceof Error) {
    if (err.message === "UNAUTHORIZED") {
      return jsonError("Authentication required.", 401, "UNAUTHORIZED");
    }
    if (err.message === "FORBIDDEN") {
      return jsonError("Administrator access required.", 403, "FORBIDDEN");
    }
    if (err.message === "CSRF_ORIGIN_MISMATCH") {
      return jsonError("Invalid request origin.", 403, "CSRF_BLOCKED");
    }
    if (err.message === "DATABASE_NOT_CONFIGURED") {
      return jsonError(
        "Database is not configured yet. Connect Supabase DATABASE_URL and DIRECT_URL in .env to enable persistence.",
        503,
        "DATABASE_NOT_CONFIGURED"
      );
    }
    return jsonError(err.message, 400);
  }

  return jsonError("Unexpected server error.", 500, "INTERNAL_ERROR");
}

