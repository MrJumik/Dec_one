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
import { readImpersonationToken } from "@/lib/auth/session-token";

interface ExitBody {
  reason?: string;
}

export async function POST(request: Request) {
  const auth = await readServerPrincipal();
  if (!auth.ok) {
    return auth.response;
  }

  if (!auth.principal.impersonationSessionId) {
    return NextResponse.json(
      { code: "forbidden", message: "No active impersonation session." },
      { status: 403 }
    );
  }

  const meta = readImpersonationToken(
    (await headers()).get(IMPERSONATION_HEADER)
  );
  if (!meta) {
    return NextResponse.json(
      { code: "unauthorized", message: "Impersonation session is invalid or expired." },
      { status: 401 }
    );
  }

  let body: ExitBody = {};
  try {
    body = (await request.json()) as ExitBody;
  } catch {
    // An empty body is valid for the regular exit action.
  }

  try {
    await revokeImpersonationSession(meta.sessionId, new Date().toISOString());
    await recordServerAuditEvent({
      action: body.reason === "expired" ? "impersonation_expired" : "impersonation_exited",
      actorId: auth.principal.actorId,
      actorName: auth.principal.actorName,
      actorRole: auth.principal.actorRole,
      targetId: meta.targetId,
      targetName: meta.targetName,
      metadata: { sessionId: meta.sessionId, targetRole: meta.targetRole },
    });
  } catch {
    return NextResponse.json(
      { code: "server_error", message: "Unable to end the impersonation session." },
      { status: 500 }
    );
  }

  return NextResponse.json(
    { success: true, actorId: auth.principal.actorId },
    { headers: { "Cache-Control": "no-store" } }
  );
}
