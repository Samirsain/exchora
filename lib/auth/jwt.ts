import { SignJWT, jwtVerify } from "jose";
import { getAuthSecret } from "@/lib/security/crypto";

export const SESSION_COOKIE_NAME = "exchora_session";

export interface SessionTokenPayload {
  sub: string;
  sid: string;
  role: "CUSTOMER" | "ADMIN";
  email: string;
}

function getSecretKey(): Uint8Array {
  return new TextEncoder().encode(getAuthSecret());
}

export async function signSessionJwt(
  payload: SessionTokenPayload,
  expiresInSeconds: number
): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(Math.floor(Date.now() / 1000) + expiresInSeconds)
    .sign(getSecretKey());
}

export async function verifySessionJwt(
  token: string
): Promise<SessionTokenPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    if (
      typeof payload.sub !== "string" ||
      typeof payload.sid !== "string" ||
      (payload.role !== "CUSTOMER" && payload.role !== "ADMIN") ||
      typeof payload.email !== "string"
    ) {
      return null;
    }
    return {
      sub: payload.sub,
      sid: payload.sid,
      role: payload.role,
      email: payload.email,
    };
  } catch {
    return null;
  }
}

