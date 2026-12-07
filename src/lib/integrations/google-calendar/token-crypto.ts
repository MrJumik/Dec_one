import {
  createCipheriv,
  createDecipheriv,
  createHash,
  randomBytes,
} from "node:crypto";

import {
  getGoogleCalendarConfig,
  GoogleCalendarConfigError,
} from "@/lib/integrations/google-calendar/config";

export interface GoogleTokenPayload {
  accessToken: string;
  refreshToken?: string;
  scope?: string;
  tokenType?: string;
  expiryDate?: number;
}

function encryptionKey(): Buffer {
  return createHash("sha256")
    .update(getGoogleCalendarConfig().tokenSecret)
    .digest();
}

/** AES-256-GCM: base64(iv):base64(authTag):base64(ciphertext). */
export function encryptGoogleTokens(payload: GoogleTokenPayload): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", encryptionKey(), iv);
  const ciphertext = Buffer.concat([
    cipher.update(JSON.stringify(payload), "utf8"),
    cipher.final(),
  ]);
  const tag = cipher.getAuthTag();

  return [
    iv.toString("base64"),
    tag.toString("base64"),
    ciphertext.toString("base64"),
  ].join(":");
}

export function decryptGoogleTokens(value: string): GoogleTokenPayload {
  const parts = value.split(":");
  if (parts.length !== 3) {
    throw new GoogleCalendarConfigError("Stored Google token payload is malformed.");
  }

  const [iv, tag, ciphertext] = parts;
  const decipher = createDecipheriv(
    "aes-256-gcm",
    encryptionKey(),
    Buffer.from(iv, "base64")
  );
  decipher.setAuthTag(Buffer.from(tag, "base64"));

  const plaintext = Buffer.concat([
    decipher.update(Buffer.from(ciphertext, "base64")),
    decipher.final(),
  ]).toString("utf8");
  const parsed: unknown = JSON.parse(plaintext);
  if (
    !parsed ||
    typeof parsed !== "object" ||
    typeof (parsed as GoogleTokenPayload).accessToken !== "string"
  ) {
    throw new GoogleCalendarConfigError("Stored Google token payload is invalid.");
  }
  return parsed as GoogleTokenPayload;
}
