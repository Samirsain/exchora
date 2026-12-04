import * as OTPAuth from "otpauth";
import QRCode from "qrcode";
import crypto from "node:crypto";
import { hashToken } from "@/lib/security/crypto";

export function generateTotpSetup(email: string) {
  const secret = new OTPAuth.Secret({ size: 20 });
  const totp = new OTPAuth.TOTP({
    issuer: "Exchora",
    label: email,
    algorithm: "SHA1",
    digits: 6,
    period: 30,
    secret,
  });

  return {
    base32Secret: secret.base32,
    otpauthUri: totp.toString(),
  };
}

export async function generateTotpQrDataUrl(otpauthUri: string): Promise<string> {
  return QRCode.toDataURL(otpauthUri, {
    width: 220,
    margin: 2,
    color: {
      dark: "#123B50",
      light: "#FFFFFF",
    },
  });
}

export function verifyTotpCode(base32Secret: string, token: string): boolean {
  const sanitized = token.replace(/\s+/g, "");
  if (!/^\d{6}$/.test(sanitized)) return false;

  const totp = new OTPAuth.TOTP({
    issuer: "Exchora",
    algorithm: "SHA1",
    digits: 6,
    period: 30,
    secret: OTPAuth.Secret.fromBase32(base32Secret),
  });

  const delta = totp.validate({ token: sanitized, window: 1 });
  return delta !== null;
}

export function generateBackupCodes(count = 8): {
  plain: string[];
  hashed: string[];
} {
  const plain: string[] = [];
  const hashed: string[] = [];
  for (let i = 0; i < count; i += 1) {
    const code = `${crypto.randomBytes(2).toString("hex").toUpperCase()}-${crypto
      .randomBytes(2)
      .toString("hex")
      .toUpperCase()}`;
    plain.push(code);
    hashed.push(hashToken(code));
  }
  return { plain, hashed };
}

