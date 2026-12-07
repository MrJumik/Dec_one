import { NextResponse } from "next/server";

import { requireBridgeScope } from "@/features/bridge/services/bridge-auth.service";
import { ensureBridgeDepartments } from "@/features/bridge/services/department-catalog.service";
import { canAccessBase } from "@/features/candidates/utils/candidate-access";
import { resolveAccessibleBaseIds } from "@/lib/local-db/api-helpers";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request): Promise<NextResponse> {
  const auth = await requireBridgeScope(request, "departments:read");
  if (!auth.ok) return auth.response;

  const accessibleBaseIds = await resolveAccessibleBaseIds(auth.principal);
  const departments = await ensureBridgeDepartments();

  const data = departments.filter((department) =>
    department.baseIds.some((baseId) => canAccessBase(baseId, accessibleBaseIds))
  );

  return NextResponse.json({ data });
}
