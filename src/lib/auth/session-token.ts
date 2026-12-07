import { createHmac, timingSafeEqual } from "node:crypto";

import { resolveSessionSecret } from "@/lib/auth/session-secret";
import {
  ACTOR_SESSION_COOKIE,
  IMPERSONATION_COOKIE,
  IMPERSONATION_EXCHANGE_COOKIE,
  IMPERSONATION_HEADER,
  IMPERSONATION_STORAGE_KEY,
  type ActorSessionPayload,
  type ExchangeTokenPayload,
  type ImpersonationSessionMeta,
} from "@/lib/auth/session-token-types";

export {
  ACTOR_SESSION_COOKIE,
  IMPERSONATION_COOKIE,
  IMPERSONATION_EXCHANGE_COOKIE,
  IMPERSONATION_HEADER,
  IMPERSONATION_STORAGE_KEY,
};

export type { ActorSessionPayload, ExchangeTokenPayload, ImpersonationSessionMeta };

function resolveSecret(): string {
  return resolveSessionSecret();
}

function sign(value: string): string {
  return createHmac("sha256", resolveSecret()).update(value).digest("base64url");
}

function encode<T>(payload: T): string {
  const body = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const signature = sign(body);

  return `${body}.${signature}`;
}

function decode<T>(token: string | undefined | null): T | null {
  if (!token) {
    return null;
  }

  const [body, signature] = token.split(".");
  if (!body || !signature) {
    return null;
  }

  const expected = sign(body);
  const actualBuffer = Buffer.from(signature);
  const expectedBuffer = Buffer.from(expected);
  if (
    actualBuffer.length !== expectedBuffer.length ||
    !timingSafeEqual(actualBuffer, expectedBuffer)
  ) {
    return null;
  }

  try {
    const payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as T;
    return payload;
  } catch {
    return null;
  }
}

function isExpired(expiresAt: string): boolean {
  const timestamp = Date.parse(expiresAt);
  return !Number.isFinite(timestamp) || timestamp <= Date.now();
}

export function createActorSessionToken(
  payload: ActorSessionPayload
): string {
  return encode(payload);
}

export function readActorSessionToken(
  token: string | undefined | null
): ActorSessionPayload | null {
  const payload = decode<ActorSessionPayload>(token);
  if (!payload?.userId || !payload.fullName || !payload.role || !payload.expiresAt || isExpired(payload.expiresAt)) {
    return null;
  }

  return payload;
}

export function createImpersonationToken(
  meta: ImpersonationSessionMeta
): string {
  return encode(meta);
}

export function readImpersonationToken(
  token: string | undefined | null
): ImpersonationSessionMeta | null {
  const payload = decode<ImpersonationSessionMeta>(token);
  if (
    !payload?.sessionId ||
    !payload.actorId ||
    !payload.actorName ||
    !payload.targetId ||
    !payload.targetName ||
    !payload.targetRole ||
    !payload.targetEmail ||
    !payload.targetInitials ||
    !payload.expiresAt ||
    isExpired(payload.expiresAt)
  ) {
    return null;
  }

  return payload;
}

export function createExchangeToken(payload: ExchangeTokenPayload): string {
  return encode(payload);
}

export function readExchangeToken(
  token: string | undefined | null
): ExchangeTokenPayload | null {
  const payload = decode<ExchangeTokenPayload>(token);
  if (!payload?.tokenId || !payload.sessionId || !payload.expiresAt || isExpired(payload.expiresAt)) {
    return null;
  }

  return payload;
}
