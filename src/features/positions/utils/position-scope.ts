import type { Position } from "@/features/positions/types/position.types";
import { buildScopeSubject } from "@/lib/access-control/subjects";
import type { ScopeContext, ScopeSubject } from "@/lib/access-control/types";

export function positionToScopeSubject(
  position: Position,
  context: ScopeContext
): ScopeSubject {
  return buildScopeSubject(context, {
    id: position.id,
    ownerName: position.recruiter,
    department: position.department,
    relatedNames: [position.recruiter, position.hiringManager],
  });
}
