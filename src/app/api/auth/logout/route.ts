import { headers } from "next/headers";
import { NextResponse } from "next/server";

import {
  IMPERSONATION_HEADER,
  readServerPrincipal,
} from "@/features/auth/utils/require-api-permission";
import {
  recordServerAuditEvent,
  revokeImpersonationSession,
} from "@/lib/auth/server-audit";
import {
  ACTOR_SESSION_COOKIE,
  IMPERSONATION_EXCHANGE_COOKIE,
  readImpersonationToken,
} from "@/lib/auth/session-token";

export async function POST() {
  const headerStore = await headers();
  if (headerStore.has(IMPERSONATION_HEADER)) {
    const auth = await readServerPrincipal();
    if (auth.ok && auth.principal.impersonationSessionId) {
      const meta = readImpersonationToken(headerStore.get(IMPERSONATION_HEADER));
      if (meta) {
        await revokeImpersonationSession(meta.sessionId, new Date().toISOString()).catch(
          () => null
        );
        await recordServerAuditEvent({
          action: "impersonation_exited",
          actorId: auth.principal.actorId,
          actorName: auth.principal.actorName,
          actorRole: auth.principal.actorRole,
          targetId: meta.targetId,
          targetName: meta.targetName,
          metadata: { sessionId: meta.sessionId, targetRole: meta.targetRole, reason: "logout" },
        }).catch(() => null);
      }
    }
  }

  const response = NextResponse.json(
    { success: true },
    { headers: { "Cache-Control": "no-store" } }
  );

  response.cookies.set({
    name: ACTOR_SESSION_COOKIE,
    value: "",
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  response.cookies.set({
    name: IMPERSONATION_EXCHANGE_COOKIE,
    value: "",
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/api/impersonation/exchange",
    maxAge: 0,
  });
  return response;
}
