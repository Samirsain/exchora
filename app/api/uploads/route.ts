import { requireAuth } from "@/lib/auth/session";
import { uploadPrivateDocument } from "@/lib/storage/documents";
import { checkRateLimit, getClientIp } from "@/lib/security/rate-limit";
import {
  handleApiError,
  jsonError,
  jsonOk,
  requireSameOriginOrThrow,
} from "@/lib/api/http";

export async function POST(request: Request) {
  try {
    requireSameOriginOrThrow(request);
    const session = await requireAuth();

    const ip = getClientIp(request);
    const rl = checkRateLimit(`upload:${session.id}:${ip}`, 15, 60_000);
    if (!rl.allowed) {
      return jsonError("Too many upload requests. Please wait.", 429);
    }

    const formData = await request.formData();
    const file = formData.get("file");
    const folderRaw = formData.get("folder");
    const folder = folderRaw === "kyc" ? "kyc" : "payment-proofs";

    if (!(file instanceof File)) {
      return jsonError("A document file is required.", 400);
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const uploaded = await uploadPrivateDocument({
      folder,
      userId: session.id,
      fileName: file.name,
      mimeType: file.type,
      buffer,
    });

    return jsonOk(uploaded, 201);
  } catch (err) {
    return handleApiError(err);
  }
}

