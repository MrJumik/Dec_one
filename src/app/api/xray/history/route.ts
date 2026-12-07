import { randomUUID } from "node:crypto";

import { NextResponse } from "next/server";

import { requireApiPermission } from "@/features/auth/utils/require-api-permission";
import {
  listXRayHistory,
  saveXRayHistoryItem,
} from "@/features/xray/services/xray-history-db";
import { parseXRayHistoryItem } from "@/features/xray/utils/history-schema";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(): Promise<NextResponse> {
  const auth = await requireApiPermission("use_xray");
  if (!auth.ok) {
    return auth.response;
  }

  try {
    const items = await listXRayHistory(auth.principal.userId);
    return NextResponse.json({ ok: true, items });
  } catch {
    return NextResponse.json(
      { ok: false, error: { code: "HISTORY_ERROR", message: "Failed to read X-Ray history." } },
      { status: 500 }
    );
  }
}

export async function POST(request: Request): Promise<NextResponse> {
  const auth = await requireApiPermission("use_xray");
  if (!auth.ok) {
    return auth.response;
  }

  try {
    const body = (await request.json()) as { item?: unknown };
    const parsed = parseXRayHistoryItem(body.item);
    if (!parsed) {
      return NextResponse.json(
        { ok: false, error: { code: "INVALID_ITEM", message: "Invalid history item." } },
        { status: 400 }
      );
    }

    const item = {
      ...parsed,
      id: parsed.id.slice(0, 128) || randomUUID(),
      createdAt: parsed.createdAt || new Date().toISOString(),
    };
    const saved = await saveXRayHistoryItem(auth.principal.userId, item);
    return NextResponse.json({ ok: true, item: saved });
  } catch {
    return NextResponse.json(
      { ok: false, error: { code: "HISTORY_ERROR", message: "Failed to save X-Ray history." } },
      { status: 500 }
    );
  }
}
