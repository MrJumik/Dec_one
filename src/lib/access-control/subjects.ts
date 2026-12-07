import type { ScopeContext, ScopeSubject } from "@/lib/access-control/types";

interface BuildScopeSubjectInput {
  id?: string | null;
  ownerId?: string | null;
  ownerName?: string | null;
  department?: string | null;
  relatedNames?: Array<string | null | undefined>;
}

/**
 * Converts feature entity fields into a normalized access-control subject.
 * Name-based ownership is resolved through the managed user directory because
 * demo data stores recruiters as names rather than stable user ids.
 */
export function buildScopeSubject(
  context: ScopeContext,
  input: BuildScopeSubjectInput
): ScopeSubject {
  const owner =
    context.users.find((user) => input.ownerId && user.id === input.ownerId) ??
    context.users.find((user) => user.fullName === input.ownerName) ??
    null;

  const ownerName = owner?.fullName ?? input.ownerName ?? null;
  const relatedNames = [input.ownerName, ownerName, ...(input.relatedNames ?? [])]
    .filter((value): value is string => Boolean(value))
    .filter((value, index, values) => values.indexOf(value) === index);

  return {
    id: input.id,
    ownerId: owner?.id ?? input.ownerId ?? null,
    ownerName,
    ownerTeamLead: owner?.teamLead ?? null,
    department: input.department ?? owner?.department ?? null,
    relatedNames,
  };
}
