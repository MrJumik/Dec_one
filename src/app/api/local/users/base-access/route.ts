import { NextResponse } from "next/server";

import { isProtectedRole } from "@/features/auth/types/auth.types";
import { requireApiPermission } from "@/features/auth/utils/require-api-permission";
import { normalizeCandidateBaseIds } from "@/features/candidates/constants/candidate-bases";
import { resolveServerUser } from "@/lib/auth/server-user-catalog";
import { apiError } from "@/lib/local-db/api-helpers";
import {
  getUserBaseAccessOverride,
  setUserBaseAccessOverride,
} from "@/lib/local-db/user-access-db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function normalizeBaseIds(value: unknown): string[] | null | undefined {
  if (value === undefined || value === null) return value ?? null;
  if (!Array.isArray(value)) return undefined;

  return normalizeCandidateBaseIds(value);
}

async function canModifyTarget(userId: string, actorRole: string): Promise<boolean> {
  const target = await resolveServerUser({ userId });
  if (!target || target.status !== "active") {
    return false;
  }

  return !isProtectedRole(target.role) || actorRole === "super_admin";
}

export async function PATCH(request: Request) {
  const auth = await requireApiPermission("manage_users");
  if (!auth.ok) return auth.response;

  let body: { userId?: unknown; baseIds?: unknown };
  try {
    body = (await request.json()) as { userId?: unknown; baseIds?: unknown };
  } catch {
    return apiError("invalid_request", "Invalid request body.", 400);
  }

  if (typeof body.userId !== "string" || !body.userId) {
    return apiError("invalid_request", "A user id is required.", 400);
  }

  const baseIds = normalizeBaseIds(body.baseIds);
  if (baseIds === undefined) {
    return apiError("invalid_request", "Invalid base access value.", 400);
  }

  if (!(await canModifyTarget(body.userId, auth.principal.role))) {
    return apiError("target_not_modifiable", "Target user cannot be modified.", 403);
  }

  await setUserBaseAccessOverride(body.userId, Array.isArray(baseIds) ? baseIds : null);
  return NextResponse.json({ data: { userId: body.userId, baseIds } });
}

export async function POST(request: Request) {
  const auth = await requireApiPermission("manage_users");
  if (!auth.ok) return auth.response;

  let body: { grants?: Record<string, unknown> };
  try {
    body = (await request.json()) as { grants?: Record<string, unknown> };
  } catch {
    return apiError("invalid_request", "Invalid request body.", 400);
  }

  if (!body.grants || typeof body.grants !== "object" || Array.isArray(body.grants)) {
    return apiError("invalid_request", "Expected a grants object.", 400);
  }

  let imported = 0;
  for (const [userId, rawBaseIds] of Object.entries(body.grants)) {
    const baseIds = normalizeBaseIds(rawBaseIds);
    if (baseIds === undefined) continue;

    // The one-time browser bridge must never replace grants already made in the app.
    if ((await getUserBaseAccessOverride(userId)).hasOverride) continue;
    if (!(await canModifyTarget(userId, auth.principal.role))) continue;

    await setUserBaseAccessOverride(userId, Array.isArray(baseIds) ? baseIds : null);
    imported += 1;
  }

  return NextResponse.json({ data: { imported } });
}
