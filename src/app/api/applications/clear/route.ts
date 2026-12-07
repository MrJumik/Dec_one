import { NextResponse } from "next/server";

import { requireApiPermission } from "@/features/auth/utils/require-api-permission";
import { applicationRepository } from "@/lib/repositories";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Soft-deletes applications only after re-checking the signed actor session. */
export async function POST(): Promise<NextResponse> {
  const auth = await requireApiPermission("delete_candidates");
  if (!auth.ok) return auth.response;

  await applicationRepository.clearAll();
  return NextResponse.json(
    { ok: true },
    { headers: { "Cache-Control": "no-store" } }
  );
}
