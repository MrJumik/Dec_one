import { NextResponse } from "next/server";

import type { ServerPrincipal } from "@/features/auth/utils/require-api-permission";
import { forbidden } from "@/features/auth/utils/require-api-permission";
import { canAccessBase, getAccessibleBaseIds } from "@/features/candidates/utils/candidate-access";
import { getUserBaseAccessOverride } from "@/lib/local-db/user-access-db";

/**
 * Base permissions are resolved from the authenticated server catalog plus any
 * server-side grant overrides, never from browser-supplied headers.
 * `null` means unrestricted access.
 */
export async function resolveAccessibleBaseIds(
  principal: ServerPrincipal
): Promise<string[] | null> {
  const override = await getUserBaseAccessOverride(principal.userId);
  const allowedBaseIds = override.hasOverride
    ? override.baseIds ?? undefined
    : principal.allowedBaseIds;

  return getAccessibleBaseIds(
    { role: principal.role, allowedBaseIds },
    { role: principal.role, allowedBaseIds }
  );
}

export function assertBaseAccess(
  candidateBase: string | undefined,
  accessibleBaseIds: readonly string[] | null
): NextResponse | null {
  return canAccessBase(candidateBase, accessibleBaseIds)
    ? null
    : forbidden("You do not have access to this candidate base.");
}

export function apiError(code: string, message: string, status: number): NextResponse {
  return NextResponse.json({ code, message }, { status });
}
