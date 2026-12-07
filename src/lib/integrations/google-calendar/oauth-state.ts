import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";

import { getGoogleCalendarConfig } from "@/lib/integrations/google-calendar/config";
import type { GoogleCalendarOwnerKind } from "@/lib/integrations/google-calendar/config";

export interface GoogleOAuthState {
  actorId: string;
  ownerKind: GoogleCalendarOwnerKind;
  ownerUserId?: string;
  externalPersonId?: string;
  expiresAt: string;
  nonce: string;
}

function sign(payload: string): string {
  return createHmac("sha256", getGoogleCalendarConfig().tokenSecret)
    .update(`calendar-oauth-state:${payload}`)
    .digest("base64url");
}

export function createGoogleOAuthState(
  input: Omit<GoogleOAuthState, "expiresAt" | "nonce">,
  ttlMinutes = 10
): string {
  const payload = Buffer.from(
    JSON.stringify({
      ...input,
      expiresAt: new Date(Date.now() + ttlMinutes * 60_000).toISOString(),
      nonce: randomNonce(),
    })
  ).toString("base64url");
  return `${payload}.${sign(payload)}`;
}

function randomNonce(): string {
  return randomUUID();
}

export function verifyGoogleOAuthState(value: string): GoogleOAuthState | null {
  const [payload, signature, ...rest] = value.split(".");
  if (!payload || !signature || rest.length > 0) return null;

  const expected = Buffer.from(sign(payload));
  const actual = Buffer.from(signature);
  if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) return null;

  try {
    const parsed: unknown = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (!parsed || typeof parsed !== "object") return null;
    const state = parsed as GoogleOAuthState;
    if (
      typeof state.actorId !== "string" ||
      (state.ownerKind !== "internal" && state.ownerKind !== "external") ||
      typeof state.expiresAt !== "string" ||
      typeof state.nonce !== "string" ||
      Date.parse(state.expiresAt) <= Date.now()
    ) {
      return null;
    }
    if (
      (state.ownerKind === "internal" && !state.ownerUserId) ||
      (state.ownerKind === "external" && !state.externalPersonId)
    ) {
      return null;
    }
    return state;
  } catch {
    return null;
  }
}
