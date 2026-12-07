import { NextResponse } from "next/server";

import { requireApiPermission } from "@/features/auth/utils/require-api-permission";
import { listServerUsers } from "@/lib/auth/server-user-catalog";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Minimal directory for calendar filters; never returns credentials or tokens. */
export async function GET() {
  const auth = await requireApiPermission("view_calendar");
  if (!auth.ok) return auth.response;

  const users = await listServerUsers();
  return NextResponse.json({
    data: users.map((user) => ({
      id: user.id,
      fullName: user.fullName,
      email: user.email,
      role: user.role,
    })),
  });
}
