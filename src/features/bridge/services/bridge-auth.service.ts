import { NextResponse } from "next/server";

import {
  buildServerPrincipal,
  type ServerPrincipal,
} from "@/features/auth/utils/require-api-permission";
import { resolveBridgeApiKey } from "@/features/bridge/services/bridge-api-key-db";
import {
  BRIDGE_SCOPE_PERMISSIONS,
  hasBridgeAccess,
  type BridgeApiScope,
} from "@/features/bridge/types/bridge.types";
import { resolveServerUser } from "@/lib/auth/server-user-catalog";

interface BridgeAuthSuccess {
  ok: true;
  principal: ServerPrincipal;
  keyId: string;
}

interface BridgeAuthFailure {
  ok: false;
  response: NextResponse;
}

export type BridgeAuthResult = BridgeAuthSuccess | BridgeAuthFailure;

function extractApiKey(request: Request): string | null {
  const authorization = request.headers.get("authorization");
  if (authorization?.startsWith("Bearer ")) {
    const value = authorization.slice("Bearer ".length).trim();
    if (value) return value;
  }

  return request.headers.get("x-api-key")?.trim() || null;
}

function bridgeError(code: string, message: string, status: number): NextResponse {
  return NextResponse.json({ code, message }, { status });
}

/**
 * Authenticates a bridge request with a hashed API key bound to a local user.
 * The bound user's live role, status and permissions are re-resolved on every
 * request; browser headers cannot elevate access.
 */
export async function requireBridgeScope(
  request: Request,
  scope: BridgeApiScope
): Promise<BridgeAuthResult> {
  const rawKey = extractApiKey(request);
  if (!rawKey) {
    return {
      ok: false,
      response: bridgeError("unauthorized", "A bridge API key is required.", 401),
    };
  }

  const key = await resolveBridgeApiKey(rawKey);
  if (!key) {
    return {
      ok: false,
      response: bridgeError("unauthorized", "Invalid or expired bridge API key.", 401),
    };
  }

  if (!key.scopes.includes(scope)) {
    return {
      ok: false,
      response: bridgeError("insufficient_scope", `Missing scope: ${scope}.`, 403),
    };
  }

  const user = await resolveServerUser({ userId: key.userId });
  if (!user || user.status !== "active") {
    return {
      ok: false,
      response: bridgeError("unauthorized", "The API key owner is not active.", 401),
    };
  }

  const principal = buildServerPrincipal(user);
  if (!hasBridgeAccess(principal.permissionSet)) {
    return {
      ok: false,
      response: bridgeError("forbidden", "The API key owner no longer has DEC ONE Bridge access.", 403),
    };
  }

  if (!principal.permissionSet.has(BRIDGE_SCOPE_PERMISSIONS[scope])) {
    return {
      ok: false,
      response: bridgeError("forbidden", "The API key owner lacks the required permission.", 403),
    };
  }

  return { ok: true, principal, keyId: key.id };
}
