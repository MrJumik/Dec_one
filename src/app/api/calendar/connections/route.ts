import { NextResponse } from "next/server";

import { listExternalPeople } from "@/features/calendar/services/calendar-db";
import { listGoogleConnectionsForPrincipal } from "@/features/calendar/services/google-connection.service";
import { requireApiPermission } from "@/features/auth/utils/require-api-permission";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireApiPermission("view_calendar");
  if (!auth.ok) return auth.response;

  const canManageAll = auth.principal.permissionSet.has("manage_calendar_connections");
  const [connections, people] = await Promise.all([
    listGoogleConnectionsForPrincipal(auth.principal),
    canManageAll ? listExternalPeople() : Promise.resolve([]),
  ]);

  return NextResponse.json({
    data: {
      connections,
      canManageAll,
      // Contact labels only: no ATS account is created for external people.
      externalPeople: canManageAll
        ? people.map((person) => ({
            id: person.id,
            displayName: person.displayName,
            email: person.email,
          }))
        : [],
    },
  });
}
