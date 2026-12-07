import type { NextResponse } from "next/server";

import {
  forbidden,
  readServerPrincipal,
  type ServerPrincipal,
} from "@/features/auth/utils/require-api-permission";
import { hasBridgeAccess } from "@/features/bridge/types/bridge.types";

export interface BridgeKeyAccessSuccess {
  ok: true;
  principal: ServerPrincipal;
  /** Admins manage all keys; individually granted users manage only their own. */
  canManageAll: boolean;
}

export interface BridgeKeyAccessFailure {
  ok: false;
  response: NextResponse;
}

export type BridgeKeyAccessResult = BridgeKeyAccessSuccess | BridgeKeyAccessFailure;

/** Guards the ATS-side key management endpoints for admins and granted users. */
export async function requireBridgeKeyAccess(): Promise<BridgeKeyAccessResult> {
  const auth = await readServerPrincipal();
  if (!auth.ok) return auth;

  if (!hasBridgeAccess(auth.principal.permissionSet)) {
    return { ok: false, response: forbidden("DEC ONE Bridge access is required.") };
  }

  return {
    ok: true,
    principal: auth.principal,
    canManageAll: auth.principal.permissionSet.has("manage_integrations"),
  };
}
