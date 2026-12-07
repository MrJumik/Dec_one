import { resolveSessionSecret } from "@/lib/auth/session-secret";
import type { ActorSessionPayload } from "@/lib/auth/session-token-types";

function decodeBase64Url(value: string): Uint8Array<ArrayBuffer> {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, "=");
  const binary = atob(padded);
  const bytes = new Uint8Array(new ArrayBuffer(binary.length));

  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }

  return bytes;
}

function isExpired(expiresAt: unknown): boolean {
  if (typeof expiresAt !== "string") return true;
  const timestamp = Date.parse(expiresAt);
  return !Number.isFinite(timestamp) || timestamp <= Date.now();
}

/**
 * Edge-compatible verification of the httpOnly actor session cookie.
 * Uses Web Crypto so it can run in Next.js middleware.
 */
export async function verifyActorSessionToken(
  token: string | undefined | null
): Promise<ActorSessionPayload | null> {
  if (!token) return null;

  const parts = token.split(".");
  if (parts.length !== 2) return null;

  const [body, signature] = parts;
  if (!body || !signature) return null;

  try {
    const key = await crypto.subtle.importKey(
      "raw",
      new TextEncoder().encode(resolveSessionSecret()),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["verify"]
    );

    const isValid = await crypto.subtle.verify(
      "HMAC",
      key,
      decodeBase64Url(signature),
      new TextEncoder().encode(body)
    );

    if (!isValid) return null;

    const payload = JSON.parse(
      new TextDecoder().decode(decodeBase64Url(body))
    ) as Partial<ActorSessionPayload>;

    if (
      !payload.userId ||
      !payload.fullName ||
      !payload.role ||
      !payload.expiresAt ||
      isExpired(payload.expiresAt)
    ) {
      return null;
    }

    return payload as ActorSessionPayload;
  } catch {
    return null;
  }
}
