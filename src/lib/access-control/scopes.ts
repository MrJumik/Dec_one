import type { DataScopeModule } from "@/features/auth/types/auth.types";

import type { EffectiveAccess, ScopeContext, ScopeSubject } from "@/lib/access-control/types";

function matchesNames(values: Array<string | null | undefined>, target?: string | null): boolean {
  if (!target) {
    return false;
  }

  return values.some((value) => value === target);
}

function matchesCustom(
  custom: { userIds: string[]; departmentIds: string[] } | undefined,
  subject: ScopeSubject,
  context: ScopeContext
): boolean {
  if (!custom) {
    return false;
  }

  const actorId = context.actor?.id;
  const actorName = context.actor?.fullName;
  const customNames = context.users
    .filter((user) => custom.userIds.includes(user.id))
    .map((user) => user.fullName);

  return (
    (Boolean(actorId) && custom.userIds.includes(actorId as string)) ||
    (Boolean(subject.id) && custom.userIds.includes(subject.id as string)) ||
    (Boolean(subject.ownerId) && custom.userIds.includes(subject.ownerId as string)) ||
    matchesNames([...custom.userIds, ...customNames], subject.ownerName) ||
    matchesNames([...custom.userIds, ...customNames], actorName) ||
    matchesNames(custom.departmentIds, subject.department) ||
    matchesNames(custom.departmentIds, context.actor?.department)
  );
}

export function isSubjectInScope(
  access: EffectiveAccess,
  module: DataScopeModule,
  subject: ScopeSubject,
  context: ScopeContext
): boolean {
  const scope = access.scopes[module];
  if (!scope || !context.actor) {
    return false;
  }

  if (scope.mode === "all") {
    return true;
  }

  const actor = context.actor;
  const teamLeadNames = context.users
    .filter((user) => user.teamLead === actor.fullName)
    .map((user) => user.fullName);
  const teamDepartments = context.users
    .filter((user) => user.teamLead === actor.fullName)
    .map((user) => user.department)
    .filter((value): value is string => Boolean(value));

  switch (scope.mode) {
    case "own":
      return (
        subject.ownerId === actor.id ||
        subject.ownerName === actor.fullName ||
        subject.id === actor.id
      );

    case "team":
      return (
        Boolean(actor.department) &&
        (subject.department === actor.department ||
          teamDepartments.includes(subject.department ?? "") ||
          teamLeadNames.includes(subject.ownerName ?? "") ||
          subject.ownerTeamLead === actor.fullName ||
          subject.ownerName === actor.fullName)
      );

    case "related":
      return (
        matchesNames(subject.relatedNames ?? [], actor.fullName) ||
        subject.ownerName === actor.fullName ||
        subject.ownerTeamLead === actor.fullName
      );

    case "custom":
      return matchesCustom(scope.custom, subject, context);

    default:
      return false;
  }
}

export function filterByDataScope<T>(
  items: readonly T[],
  module: DataScopeModule,
  toSubject: (item: T, context: ScopeContext) => ScopeSubject,
  access: EffectiveAccess,
  context: ScopeContext
): T[] {
  return items.filter((item) =>
    isSubjectInScope(access, module, toSubject(item, context), context)
  );
}
