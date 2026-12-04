import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";

const ALLOWED_DOCUMENT_TYPES = new Set([
  "application/pdf",
  "image/png",
  "image/jpeg",
  "image/webp",
]);

const ALLOWED_BRAND_TYPES = new Set([
  "image/svg+xml",
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/x-icon",
]);

const MAX_DOCUMENT_BYTES = 5 * 1024 * 1024; // 5MB
const MAX_BRAND_BYTES = 2 * 1024 * 1024; // 2MB

function getSupabaseAdmin(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !key || url.includes("[PROJECT-REF]") || key.includes("your-supabase")) {
    return null;
  }
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export function isSupabaseStorageConfigured(): boolean {
  return getSupabaseAdmin() !== null;
}

export async function uploadPrivateDocument(params: {
  folder: "payment-proofs" | "kyc";
  userId: string;
  fileName: string;
  mimeType: string;
  buffer: Buffer;
}): Promise<{ storagePath: string; fileName: string; mimeType: string }> {
  if (!ALLOWED_DOCUMENT_TYPES.has(params.mimeType)) {
    throw new Error("Unsupported file type. Upload PDF, PNG, JPG, or WEBP.");
  }
  if (params.buffer.byteLength <= 0 || params.buffer.byteLength > MAX_DOCUMENT_BYTES) {
    throw new Error("Document size must be between 1 byte and 5 MB.");
  }

  const ext = path.extname(params.fileName).toLowerCase() || ".bin";
  const safeName = `${Date.now()}-${crypto.randomBytes(8).toString("hex")}${ext}`;
  const objectPath = `${params.folder}/${params.userId}/${safeName}`;

  const supabase = getSupabaseAdmin();
  if (supabase) {
    const bucket = process.env.SUPABASE_STORAGE_BUCKET || "exchora-documents";
    const { error } = await supabase.storage
      .from(bucket)
      .upload(objectPath, params.buffer, {
        contentType: params.mimeType,
        upsert: false,
      });

    if (error) {
      throw new Error(`Supabase Storage upload failed: ${error.message}`);
    }
    return {
      storagePath: `supabase://${bucket}/${objectPath}`,
      fileName: params.fileName,
      mimeType: params.mimeType,
    };
  }

  // Private local fallback outside public/ so files are never directly exposed
  const privateDir = path.join(process.cwd(), ".exchora_private_storage", params.folder, params.userId);
  await fs.mkdir(privateDir, { recursive: true });
  await fs.writeFile(path.join(privateDir, safeName), params.buffer);

  return {
    storagePath: `local://${objectPath}`,
    fileName: params.fileName,
    mimeType: params.mimeType,
  };
}

export async function getPrivateDocumentUrl(storagePath: string): Promise<string | null> {
  if (storagePath.startsWith("supabase://")) {
    const supabase = getSupabaseAdmin();
    if (!supabase) return null;
    const withoutScheme = storagePath.replace("supabase://", "");
    const slashIdx = withoutScheme.indexOf("/");
    const bucket = withoutScheme.slice(0, slashIdx);
    const key = withoutScheme.slice(slashIdx + 1);
    const { data, error } = await supabase.storage.from(bucket).createSignedUrl(key, 300);
    if (error || !data) return null;
    return data.signedUrl;
  }
  if (storagePath.startsWith("local://")) {
    return `/api/documents?path=${encodeURIComponent(storagePath)}`;
  }
  return null;
}

export async function readLocalPrivateDocument(storagePath: string): Promise<Buffer | null> {
  if (!storagePath.startsWith("local://")) return null;
  const rel = storagePath.replace("local://", "");
  const base = path.resolve(process.cwd(), ".exchora_private_storage");
  const full = path.resolve(base, rel);
  if (!full.startsWith(base + path.sep)) {
    return null;
  }
  try {
    return await fs.readFile(full);
  } catch {
    return null;
  }
}

export async function uploadBrandAsset(params: {
  slot: "logo" | "logo-dark" | "logo-light" | "favicon";
  fileName: string;
  mimeType: string;
  buffer: Buffer;
}): Promise<{ publicUrl: string }> {
  if (!ALLOWED_BRAND_TYPES.has(params.mimeType)) {
    throw new Error("Branding assets must be SVG, PNG, JPG, WEBP, or ICO.");
  }
  if (params.buffer.byteLength <= 0 || params.buffer.byteLength > MAX_BRAND_BYTES) {
    throw new Error("Branding asset size must be under 2 MB.");
  }
  if (params.mimeType === "image/svg+xml") {
    const text = params.buffer.toString("utf8").toLowerCase();
    if (text.includes("<script") || text.includes("onload=") || text.includes("onerror=")) {
      throw new Error("SVG contains disallowed active script attributes.");
    }
  }

  const ext = path.extname(params.fileName).toLowerCase() || ".svg";
  const objectName = `custom-${params.slot}-${Date.now()}${ext}`;
  const supabase = getSupabaseAdmin();

  if (supabase) {
    const bucket = process.env.SUPABASE_BRAND_BUCKET || "exchora-brand";
    const { error } = await supabase.storage.from(bucket).upload(objectName, params.buffer, {
      contentType: params.mimeType,
      upsert: true,
    });
    if (error) {
      throw new Error(`Supabase branding upload failed: ${error.message}`);
    }
    const { data } = supabase.storage.from(bucket).getPublicUrl(objectName);
    return { publicUrl: data.publicUrl };
  }

  const destDir = path.join(process.cwd(), "public", "brand", "uploads");
  await fs.mkdir(destDir, { recursive: true });
  await fs.writeFile(path.join(destDir, objectName), params.buffer);
  return { publicUrl: `/brand/uploads/${objectName}` };
}

