import { NextResponse } from "next/server";

import { requireBridgeScope } from "@/features/bridge/services/bridge-auth.service";
import {
  ensureBridgeDepartments,
  resolveDepartmentScope,
  resolvePositionDepartmentIds,
} from "@/features/bridge/services/department-catalog.service";
import type { Position } from "@/features/positions/types/position.types";
import { createServerEntityAccess } from "@/lib/access-control/server-scope";
import { listLocalEntities } from "@/lib/local-db/app-state-db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request): Promise<NextResponse> {
  const auth = await requireBridgeScope(request, "vacancies:read");
  if (!auth.ok) return auth.response;

  const requestedDepartmentId = new URL(request.url).searchParams.get("departmentId");
  const departments = await ensureBridgeDepartments();

  let departmentScope: string[] | null = null;
  if (requestedDepartmentId) {
    departmentScope = resolveDepartmentScope(departments, requestedDepartmentId);
    if (!departmentScope) {
      return NextResponse.json(
        { code: "invalid_department", message: "Unknown departmentId." },
        { status: 400 }
      );
    }
  }

  const access = await createServerEntityAccess(auth.principal);
  const positions = await listLocalEntities<Position>("positions");

  const data = positions
    .filter((position) => position.status === "active")
    .filter((position) => access.canAccessPosition(position.id))
    .filter((position) => {
      if (!departmentScope) return true;
      const positionDepartmentIds = resolvePositionDepartmentIds(
        departments,
        position.department
      );
      return positionDepartmentIds.some((id) => departmentScope.includes(id));
    })
    .map((position) => ({
      id: position.id,
      title: position.name,
      name: position.name,
      department: position.department,
      departmentIds: resolvePositionDepartmentIds(departments, position.department),
      departmentId: resolvePositionDepartmentIds(departments, position.department)[0] ?? null,
      status: position.status,
      priority: position.priority,
      baseIds: position.baseIds ?? [],
      keywords: position.keywords ?? [],
      recruiter: position.recruiter,
      hiringManager: position.hiringManager,
      salaryFrom: position.salaryFrom,
      salaryTo: position.salaryTo,
      currency: position.currency,
      hiringGoal: position.hiringGoal,
      currentHired: position.currentHired,
      deadline: position.deadline,
      description: position.description,
      requirements: position.requirements,
    }));

  return NextResponse.json({ data });
}

