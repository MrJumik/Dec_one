import { NextRequest, NextResponse } from "next/server";

import { readServerPrincipal } from "@/features/auth/utils/require-api-permission";
import {
  listLocalPreferences,
  readLocalPreference,
  writeLocalPreference,
} from "@/lib/local-db/app-state-db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function validateKey(key: unknown): key is string {
  return typeof key === "string" && /^[a-zA-Z0-9_-]{1,64}$/.test(key);
}

export async function GET(request: NextRequest): Promise<NextResponse> {
  const auth = await readServerPrincipal();
  if (!auth.ok) return auth.response;

  const key = request.nextUrl.searchParams.get("key");
  if (key === null) {
    return NextResponse.json({ preferences: await listLocalPreferences(auth.principal.userId) });
  }
  if (!validateKey(key)) {
    return NextResponse.json({ code: "invalid_key", message: "Invalid preference key." }, { status: 400 });
  }

  return NextResponse.json({ value: await readLocalPreference(auth.principal.userId, key) });
}

export async function PUT(request: NextRequest): Promise<NextResponse> {
  const auth = await readServerPrincipal();
  if (!auth.ok) return auth.response;

  const body = (await request.json().catch(() => null)) as {
    key?: unknown;
    value?: unknown;
  } | null;
  if (!body || !validateKey(body.key)) {
    return NextResponse.json({ code: "invalid_key", message: "Invalid preference key." }, { status: 400 });
  }

  // The owner is always derived from the authenticated principal. Browser-
  // supplied user ids are ignored.
  await writeLocalPreference(auth.principal.userId, body.key, body.value ?? null);
  return NextResponse.json({ ok: true });
}
