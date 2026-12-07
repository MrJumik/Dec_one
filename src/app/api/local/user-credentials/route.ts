import { NextResponse } from "next/server";

import { isProtectedRole } from "@/features/auth/types/auth.types";
import { requireApiPermission } from "@/features/auth/utils/require-api-permission";
import { resolveServerUser } from "@/lib/auth/server-user-catalog";
import { apiError } from "@/lib/local-db/api-helpers";
import { isLocalSqliteDriver } from "@/lib/local-db/driver";
import { setLocalUserPassword } from "@/lib/local-db/user-credentials-db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const auth = await requireApiPermission("manage_users");
  if (!auth.ok) return auth.response;

  if (!isLocalSqliteDriver()) {
    return apiError("unsupported_driver", "Local password storage is not available.", 400);
  }

  let body: { userId?: unknown; password?: unknown };
  try {
    body = (await request.json()) as { userId?: unknown; password?: unknown };
  } catch {
    return apiError("invalid_request", "Invalid request body.", 400);
  }

  if (typeof body.userId !== "string" || !body.userId.trim()) {
    return apiError("invalid_request", "A user id is required.", 400);
  }

  const target = await resolveServerUser({ userId: body.userId.trim() });
  if (!target || target.status !== "active") {
    return apiError("user_not_found", "User not found.", 404);
  }
  if (isProtectedRole(target.role)) {
    return apiError("protected_user", "Protected user credentials cannot be changed here.", 403);
  }

  if (typeof body.password !== "string" || body.password.length < 8) {
    return apiError("invalid_request", "Password must be at least 8 characters.", 400);
  }

  await setLocalUserPassword(body.userId.trim(), body.password);
  return NextResponse.json({ data: { success: true } });
}
