import { cookies, headers } from "next/headers";
import { NextResponse } from "next/server";

import {
  IMPERSONATION_HEADER,
  requireSuperAdminActor,
} from "@/features/auth/utils/require-api-permission";
import {
  createImpersonationToken,
  IMPERSONATION_EXCHANGE_COOKIE,
  readExchangeToken,
} from "@/lib/auth/session-token";
import {
  consumeExchangeToken,
  getImpersonationSession,
} from "@/lib/auth/server-audit";
import {
  isImpersonationTargetAllowed,
  resolveServerUser,
} from "@/lib/auth/server-user-catalog";

interface ExchangeBody {
  tokenId?: string;
}

function jsonResponse(body: unknown, status = 200): NextResponse {
  const response = NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "no-store" },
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

export async function POST(request: Request) {
  if ((await headers()).has(IMPERSONATION_HEADER)) {
    return jsonResponse(
      { code: "forbidden", message: "Impersonated sessions cannot exchange impersonation tokens." },
      403
    );
  }

  const auth = await requireSuperAdminActor();
  if (!auth.ok) {
    return jsonResponse(
      { code: "unauthorized", message: "Super Administrator access required." },
      401
    );
  }

  let body: ExchangeBody;
  try {
    body = (await request.json()) as ExchangeBody;
  } catch {
    return jsonResponse(
      { code: "invalid_request", message: "Invalid request body." },
      400
    );
  }

  const cookieStore = await cookies();
  const exchange = readExchangeToken(cookieStore.get(IMPERSONATION_EXCHANGE_COOKIE)?.value);

  if (!body.tokenId || !exchange || exchange.tokenId !== body.tokenId) {
    return jsonResponse(
      { code: "invalid_exchange", message: "Exchange link is invalid or expired." },
      401
    );
  }

  let record: Awaited<ReturnType<typeof getImpersonationSession>>;
  try {
    // Consume first: every token id is single-use even if the session is gone.
    const sessionId = await consumeExchangeToken(exchange.tokenId, exchange.sessionId);
    record = sessionId ? await getImpersonationSession(sessionId) : null;
  } catch {
    return jsonResponse(
      { code: "server_error", message: "Unable to verify the impersonation link." },
      500
    );
  }

  const target = record ? await resolveServerUser({ userId: record.targetId }) : null;

  if (
    !record ||
    !target ||
    record.sessionId !== exchange.sessionId ||
    record.actorId !== auth.principal.actorId ||
    record.revokedAt ||
    !isImpersonationTargetAllowed(target) ||
    target.role !== record.targetRole ||
    Date.parse(record.expiresAt) <= Date.now()
  ) {
    return jsonResponse(
      { code: "invalid_exchange", message: "Exchange link is invalid or expired." },
      401
    );
  }

  return jsonResponse({ token: createImpersonationToken(record) });
}
