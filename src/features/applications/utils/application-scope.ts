import type { Application } from "@/features/applications/types/application.types";
import { buildScopeSubject } from "@/lib/access-control/subjects";
import type { ScopeContext, ScopeSubject } from "@/lib/access-control/types";

export function applicationToScopeSubject(
  application: Application,
  context: ScopeContext
): ScopeSubject {
  return buildScopeSubject(context, {
    id: application.id,
    ownerId: application.owner?.id,
    ownerName: application.owner?.name,
    department: application.department,
    relatedNames: [application.positionTitle, application.department],
  });
}
