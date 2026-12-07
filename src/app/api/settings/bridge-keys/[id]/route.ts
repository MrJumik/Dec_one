import { NextResponse } from "next/server";

import { requireBridgeKeyAccess } from "@/features/bridge/services/bridge-key-access";
import {
  getBridgeApiKey,
  revokeBridgeApiKey,
} from "@/features/bridge/services/bridge-api-key-db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
): Promise<NextResponse> {
  const auth = await requireBridgeKeyAccess();
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!id) {
    return NextResponse.json(
      { code: "invalid_request", message: "API key id is required." },
      { status: 400 }
    );
  }

  const key = await getBridgeApiKey(id);
  if (!key) {
    return NextResponse.json(
      { code: "not_found", message: "API key was not found or is already revoked." },
      { status: 404 }
    );
  }

  if (!auth.canManageAll && key.userId !== auth.principal.actorId) {
    return NextResponse.json(
      { code: "forbidden", message: "You can only revoke your own Bridge API keys." },
      { status: 403 }
    );
  }

  const revoked = await revokeBridgeApiKey(id);
  if (!revoked) {
    return NextResponse.json(
      { code: "not_found", message: "API key was not found or is already revoked." },
      { status: 404 }
    );
  }

  return NextResponse.json({ ok: true });
}
