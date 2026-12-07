import { NextResponse } from "next/server";

import { requireBridgeKeyAccess } from "@/features/bridge/services/bridge-key-access";
import {
  createBridgeApiKey,
  listBridgeApiKeys,
} from "@/features/bridge/services/bridge-api-key-db";
import {
  BRIDGE_API_SCOPES,
  missingBridgeScopePermissions,
} from "@/features/bridge/types/bridge.types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const API_KEY_NAME_LIMIT = 80;

export async function GET(): Promise<NextResponse> {
  const auth = await requireBridgeKeyAccess();
  if (!auth.ok) return auth.response;

  const keys = await listBridgeApiKeys();
  return NextResponse.json({
    keys: auth.canManageAll ? keys : keys.filter((key) => key.userId === auth.principal.actorId),
  });
}

export async function POST(request: Request): Promise<NextResponse> {
  const auth = await requireBridgeKeyAccess();
  if (!auth.ok) return auth.response;

  const missing = missingBridgeScopePermissions(auth.principal.permissionSet);
  if (missing.length > 0) {
    return NextResponse.json(
      {
        code: "insufficient_permissions",
        message: `Bridge access requires: ${missing.join(", ")}.`,
      },
      { status: 403 }
    );
  }

  let name = "DEC ONE Bridge";
  try {
    const body: unknown = await request.json();
    if (typeof body === "object" && body !== null && "name" in body) {
      const candidate = (body as { name?: unknown }).name;
      if (typeof candidate !== "string" || candidate.trim().length > API_KEY_NAME_LIMIT) {
        return NextResponse.json(
          { code: "invalid_request", message: "Invalid API key name." },
          { status: 400 }
        );
      }
      if (candidate.trim()) name = candidate.trim();
    }
  } catch {
    return NextResponse.json(
      { code: "invalid_request", message: "Invalid JSON body." },
      { status: 400 }
    );
  }

  const result = await createBridgeApiKey({
    userId: auth.principal.actorId,
    createdBy: auth.principal.actorName || auth.principal.actorId,
    name,
    scopes: BRIDGE_API_SCOPES,
  });

  return NextResponse.json(
    { data: { key: result.key, rawKey: result.rawKey } },
    { status: 201 }
  );
}
