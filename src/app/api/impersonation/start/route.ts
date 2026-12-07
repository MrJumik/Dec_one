import { randomUUID } from "node:crypto";

import { NextResponse } from "next/server";

import { requireSuperAdminActor } from "@/features/auth/utils/require-api-permission";
import {
  createExchangeToken,
  IMPERSONATION_EXCHANGE_COOKIE,
} from "@/lib/auth/session-token";
import {
  createImpersonationSession,
  recordServerAuditEvent,
  saveExchangeToken,
} from "@/lib/auth/server-audit";
import {
  isImpersonationTargetAllowed,
  resolveServerUser,
} from "@/lib/auth/server-user-catalog";

const IMPERSONATION_TTL_MS = 15 * 60 * 1000;
const EXCHANGE_TTL_MS = 2 * 60 * 1000;

interface StartImpersonationBody {
  userId?: string;
  email?: string;
  reason?: string;
}

export async function POST(request: Request) {
  const auth = await requireSuperAdminActor();
  if (!auth.ok) {
    return auth.response;
  }

  let body: StartImpersonationBody;
  try {
    body = (await request.json()) as StartImpersonationBody;
  } catch {
    return NextResponse.json(
      { code: "invalid_request", message: "Invalid request body." },
      { status: 400 }
    );
  }

  const target = await resolveServerUser({ userId: body.userId, email: body.email });
  if (!target) {
    return NextResponse.json(
      { code: "not_found", message: "User not found." },
      { status: 404 }
    );
  }

  if (!isImpersonationTargetAllowed(target)) {
    return NextResponse.json(
      { code: "protected_target", message: "This user cannot be impersonated." },
      { status: 403 }
    );
  }

  if (target.id === auth.principal.userId) {
    return NextResponse.json(
      { code: "invalid_target", message: "You cannot impersonate yourself." },
      { status: 400 }
    );
  }

  const now = Date.now();
  const sessionId = randomUUID();
  const expiresAt = new Date(now + IMPERSONATION_TTL_MS).toISOString();
  const meta = {
    sessionId,
    actorId: auth.principal.userId,
    actorName: auth.principal.actorName,
    actorRole: auth.principal.actorRole,
    targetId: target.id,
    targetName: target.fullName,
    targetRole: target.role,
    targetEmail: target.email,
    targetInitials: target.authUser.initials,
    targetAvatarColor: target.authUser.avatarColor,
    reason: body.reason?.trim().slice(0, 500) || undefined,
    expiresAt,
  };

  const tokenId = randomUUID();
  const exchangeExpiresAt = new Date(now + EXCHANGE_TTL_MS).toISOString();

  try {
    await createImpersonationSession({ ...meta, createdAt: new Date(now).toISOString() });
    await recordServerAuditEvent({
      action: "impersonation_started",
      actorId: meta.actorId,
      actorName: meta.actorName,
      actorRole: meta.actorRole,
      targetId: meta.targetId,
      targetName: meta.targetName,
      metadata: { sessionId, targetRole: meta.targetRole, reason: meta.reason ?? null },
    });
    await saveExchangeToken(tokenId, sessionId, exchangeExpiresAt);
  } catch {
    return NextResponse.json(
      { code: "server_error", message: "Unable to start a secure impersonation session." },
      { status: 500 }
    );
  }

  const exchangeCookie = createExchangeToken({
    tokenId,
    sessionId,
    expiresAt: exchangeExpiresAt,
  });

  const response = NextResponse.json(
    {
      exchangeUrl: `/impersonation/enter?token=${encodeURIComponent(tokenId)}`,
      expiresAt,
    },
    { headers: { "Cache-Control": "no-store" } }
  );
  response.cookies.set({
    name: IMPERSONATION_EXCHANGE_COOKIE,
    value: exchangeCookie,
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/api/impersonation/exchange",
    maxAge: Math.floor(EXCHANGE_TTL_MS / 1000),
  });

  return response;
}
