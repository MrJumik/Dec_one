import { NextResponse } from "next/server";

import { requireSuperAdminActor } from "@/features/auth/utils/require-api-permission";
import { listServerAuditEvents } from "@/lib/auth/server-audit";

export async function GET() {
  const auth = await requireSuperAdminActor();
  if (!auth.ok) {
    return auth.response;
  }

  try {
    const events = await listServerAuditEvents();
    return NextResponse.json(
      { events },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch {
    return NextResponse.json(
      { code: "server_error", message: "Unable to load impersonation audit events." },
      { status: 500 }
    );
  }
}
