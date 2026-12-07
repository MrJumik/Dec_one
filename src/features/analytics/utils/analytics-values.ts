import type { Candidate } from "@/features/candidates/types/candidate.types";
import type { Position } from "@/features/positions/types/position.types";

import type {
  AnalyticsActor,
  AnalyticsEvent,
  AnalyticsSubjectSnapshot,
  CandidateAnalyticsSnapshot,
  NewAnalyticsEvent,
  PositionAnalyticsSnapshot,
} from "@/features/analytics/types/analytics.types";

export function nullableString(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export function resolveOwnerIdentity(
  candidate: Pick<Candidate, "owner" | "recruiter">
): { id: string | null; name: string | null } {
  const ownerId = nullableString(candidate.owner?.id);
  const recruiter = nullableString(candidate.recruiter);
  return {
    id: ownerId ?? recruiter,
    name: nullableString(candidate.owner?.name) ?? recruiter,
  };
}

export function resolveSourceId(candidate: Pick<Candidate, "sourceId" | "source">): string | null {
  return nullableString(candidate.sourceId) ?? nullableString(candidate.source);
}

export function resolveActorFields(actor?: AnalyticsActor | null): Pick<
  AnalyticsEvent,
  "actorUserId" | "actorName" | "effectiveUserId" | "impersonationSessionId"
> {
  return {
    actorUserId: nullableString(actor?.actorId ?? actor?.userId),
    actorName: nullableString(actor?.actorName ?? actor?.userName),
    effectiveUserId: nullableString(actor?.userId),
    impersonationSessionId: nullableString(actor?.impersonationSessionId),
  };
}

/**
 * Every meaningful dimension participates in the key so two different edits
 * cannot collapse into one event. Builders use this same function, so a key they
 * produce is always identical to the fallback key derived at insert time.
 */
export function stableDedupeKey(event: NewAnalyticsEvent): string {
  return [
    event.entityKind,
    event.entityId,
    event.eventType,
    event.occurredAt,
    event.fromStage ?? "",
    event.toStage ?? "",
    event.fromOwnerUserId ?? "",
    event.toOwnerUserId ?? "",
    event.fromBase ?? "",
    event.toBase ?? "",
    event.fromDepartmentId ?? "",
    event.toDepartmentId ?? "",
    event.vacancyId ?? "",
    event.departmentId ?? "",
    event.seniorityId ?? "",
    event.sourceId ?? "",
    event.rejectionReasonId ?? "",
    event.reason ?? "",
  ].join("|");
}

/** Snapshot attached to candidate events before the entity is mutated again. */
export function buildCandidateSubjectSnapshot(
  candidate: Pick<
    Candidate,
    | "base"
    | "stage"
    | "owner"
    | "recruiter"
    | "vacancyId"
    | "departmentId"
    | "seniority"
    | "sourceId"
    | "source"
    | "rejectionReasonId"
  >
): AnalyticsSubjectSnapshot {
  const owner = resolveOwnerIdentity(candidate);

  return {
    recruiterId: owner.id,
    recruiterName: owner.name,
    departmentId: nullableString(candidate.departmentId),
    vacancyId: nullableString(candidate.vacancyId),
    base: nullableString(candidate.base),
    seniorityId: nullableString(candidate.seniority),
    sourceId: resolveSourceId(candidate),
    rejectionReasonId: nullableString(candidate.rejectionReasonId),
    stage: nullableString(candidate.stage),
  };
}

/** Snapshot attached to position events before the entity is mutated again. */
export function buildPositionSubjectSnapshot(
  position: Pick<Position, "id" | "status" | "recruiter" | "ownerUserId" | "departmentId" | "baseIds">
): AnalyticsSubjectSnapshot {
  return {
    recruiterId: nullableString(position.ownerUserId ?? position.recruiter),
    recruiterName: nullableString(position.recruiter),
    departmentId: nullableString(position.departmentId),
    vacancyId: nullableString(position.id),
    base: nullableString(position.baseIds?.[0]),
    seniorityId: null,
    sourceId: null,
    rejectionReasonId: null,
    stage: nullableString(position.status),
  };
}

export function buildCandidateAnalyticsSnapshot(
  candidate: Candidate,
  updatedAt: string
): CandidateAnalyticsSnapshot {
  const owner = resolveOwnerIdentity(candidate);

  return {
    candidateId: candidate.id,
    vacancyId: nullableString(candidate.vacancyId),
    departmentId: nullableString(candidate.departmentId),
    seniorityId: nullableString(candidate.seniority),
    sourceId: resolveSourceId(candidate),
    ownerUserId: owner.id,
    rejectionReasonId: nullableString(candidate.rejectionReasonId),
    firstContactAt: nullableString(candidate.firstContactAt),
    offerSentAt: nullableString(candidate.offerSentAt),
    offerAcceptedAt: nullableString(candidate.offerAcceptedAt),
    hiredAt: nullableString(candidate.hiredAt),
    base: candidate.base,
    stage: candidate.stage,
    updatedAt,
  };
}

function isPositionFilled(position: Position): boolean {
  return position.hiringGoal > 0 && position.currentHired >= position.hiringGoal;
}

export function applyPositionLifecycleTimestamps(
  position: Position,
  previous: Position | null | undefined,
  updatedAt: string
): Position {
  const next = { ...position };
  const stageChanged = previous ? previous.status !== next.status : true;

  if (stageChanged) {
    if (next.status === "active" && !nullableString(next.openedAt)) {
      next.openedAt = updatedAt;
    }
    if (next.status === "closed" && !nullableString(next.closedAt)) {
      next.closedAt = updatedAt;
    }
  }

  if (!nullableString(next.filledAt) && isPositionFilled(next)) {
    const wasFilled = previous ? isPositionFilled(previous) : false;
    if (!wasFilled) next.filledAt = updatedAt;
  }

  return next;
}

export function buildPositionAnalyticsSnapshot(
  position: Position,
  updatedAt: string
): PositionAnalyticsSnapshot {
  return {
    positionId: position.id,
    openedAt: nullableString(position.openedAt),
    closedAt: nullableString(position.closedAt),
    filledAt: nullableString(position.filledAt),
    departmentId: nullableString(position.departmentId),
    ownerUserId: nullableString(position.ownerUserId),
    hiringManagerUserId: nullableString(position.hiringManagerUserId),
    status: position.status,
    updatedAt,
  };
}
