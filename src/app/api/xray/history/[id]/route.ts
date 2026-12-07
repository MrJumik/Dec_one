import { NextResponse } from "next/server";

import { requireApiPermission } from "@/features/auth/utils/require-api-permission";
import { deleteXRayHistoryItem } from "@/features/xray/services/xray-history-db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
): Promise<NextResponse> {
  const auth = await requireApiPermission("use_xray");
  if (!auth.ok) {
    return auth.response;
  }

  const { id } = await context.params;
  if (!id) {
    return NextResponse.json(
      { ok: false, error: { code: "INVALID_ITEM", message: "History id is required." } },
      { status: 400 }
    );
  }

  try {
    await deleteXRayHistoryItem(auth.principal.userId, id);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { ok: false, error: { code: "HISTORY_ERROR", message: "Failed to delete X-Ray history item." } },
      { status: 500 }
    );
  }
}
