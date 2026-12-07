import type { Candidate } from "@/features/candidates/types/candidate.types";
import type { Position } from "@/features/positions/types/position.types";

import type {
  AnalyticsActor,
  AnalyticsEvent,
  AnalyticsEventType,
  NewAnalyticsEvent,
} from "@/features/analytics/types/analytics.types";
import {
  buildCandidateSubjectSnapshot,
  buildPositionSubjectSnapshot,
  nullableString,
  resolveActorFields,
  resolveOwnerIdentity,
  resolveSourceId,
  stableDedupeKey,
} from "@/features/analytics/utils/analytics-values";

interface BuildEventInput {
  entityKind: AnalyticsEvent["entityKind"];
  entityId: string;
  eventType: AnalyticsEventType;
  occurredAt: string;
  actor?: AnalyticsActor | null;
  overrides?: Partial<Omit<NewAnalyticsEvent, "entityKind" | "entityId" | "eventType">>;
}

function buildEvent(input: BuildEventInput): NewAnalyticsEvent {
  const event: NewAnalyticsEvent = {
    id: crypto.randomUUID(),
    entityKind: input.entityKind,
    entityId: input.entityId,
    occurredAt: input.occurredAt,
    recordedAt: new Date().toISOString(),
    eventType: input.eventType,
    ...resolveActorFields(input.actor),
    fromStage: null,
    toStage: null,
    fromOwnerUserId: null,
    toOwnerUserId: null,
    fromBase: null,
    toBase: null,
    fromDepartmentId: null,
    toDepartmentId: null,
    vacancyId: null,
    departmentId: null,
    seniorityId: null,
    sourceId: null,
    rejectionReasonId: null,
    reason: null,
    metadata: {},
    subject_snapshot: null,
    ...input.overrides,
  };

  return { ...event, dedupeKey: stableDedupeKey(event) };
}

export function buildCandidateCreationEvent(
  candidate: Candidate,
  actor?: AnalyticsActor | null
): NewAnalyticsEvent {
  const occurredAt = candidate.createdAt || new Date().toISOString();
  const owner = resolveOwnerIdentity(candidate);

  return buildEvent({
    entityKind: "candidate",
    entityId: candidate.id,
    eventType: "candidate_created",
    occurredAt,
    actor,
    overrides: {
      toStage: candidate.stage,
      toOwnerUserId: owner.id,
      toBase: candidate.base,
      vacancyId: nullableString(candidate.vacancyId),
      departmentId: nullableString(candidate.departmentId),
      seniorityId: nullableString(candidate.seniority),
      sourceId: resolveSourceId(candidate),
      subject_snapshot: buildCandidateSubjectSnapshot(candidate),
    },
  });
}

/**
 * Derives an append-only event stream from a persisted state transition. The
 * current owner from the candidate card is never used as the historical actor:
 * actor data comes from the server principal passed by the mutation boundary.
 */
export function buildCandidateChangeEvents(
  previous: Candidate,
  next: Candidate,
  actor: AnalyticsActor | undefined,
  now: string
): NewAnalyticsEvent[] {
  const events: NewAnalyticsEvent[] = [];
  const context = {
    vacancyId: nullableString(next.vacancyId),
    departmentId: nullableString(next.departmentId),
    seniorityId: nullableString(next.seniority),
    sourceId: resolveSourceId(next),
    subject_snapshot: buildCandidateSubjectSnapshot(next),
  };

  function push(
    eventType: AnalyticsEventType,
    occurredAt: string,
    overrides: Partial<NewAnalyticsEvent> = {}
  ): void {
    events.push(
      buildEvent({
        entityKind: "candidate",
        entityId: next.id,
        eventType,
        occurredAt,
        actor,
        overrides: { ...context, ...overrides },
      })
    );
  }

  if (previous.stage !== next.stage) {
    push("stage_changed", now, { fromStage: previous.stage, toStage: next.stage });
  }

  const firstContact = nullableString(next.firstContactAt);
  if (firstContact && firstContact !== nullableString(previous.firstContactAt)) {
    push("first_contact", firstContact);
  }

  const offerSent = nullableString(next.offerSentAt);
  if (offerSent && offerSent !== nullableString(previous.offerSentAt)) {
    push("offer_sent", offerSent);
  }

  const offerAccepted = nullableString(next.offerAcceptedAt);
  if (offerAccepted && offerAccepted !== nullableString(previous.offerAcceptedAt)) {
    push("offer_accepted", offerAccepted);
  }

  const hired = nullableString(next.hiredAt);
  if (hired && hired !== nullableString(previous.hiredAt)) {
    push("candidate_hired", hired);
  }

  if (next.stage === "rejected") {
    const reasonId = nullableString(next.rejectionReasonId);
    const reasonChanged = reasonId !== nullableString(previous.rejectionReasonId);
    if (previous.stage !== "rejected" || reasonChanged) {
      push("rejected", now, {
        rejectionReasonId: reasonId,
        reason: nullableString(next.rejectionReasonLabel),
      });
    }
  }

  const previousOwner = resolveOwnerIdentity(previous);
  const nextOwner = resolveOwnerIdentity(next);
  if (previousOwner.id !== nextOwner.id || previousOwner.name !== nextOwner.name) {
    push("owner_changed", now, {
      fromOwnerUserId: previousOwner.id,
      toOwnerUserId: nextOwner.id,
      metadata: {
        fromOwnerName: previousOwner.name,
        toOwnerName: nextOwner.name,
      },
    });
  }

  const previousDepartment = nullableString(previous.departmentId);
  const nextDepartment = nullableString(next.departmentId);
  if (previousDepartment !== nextDepartment) {
    push("department_changed", now, {
      fromDepartmentId: previousDepartment,
      toDepartmentId: nextDepartment,
      metadata: { fromDepartmentId: previousDepartment, toDepartmentId: nextDepartment },
    });
  }

  const previousVacancy = nullableString(previous.vacancyId);
  const nextVacancy = nullableString(next.vacancyId);
  if (previousVacancy !== nextVacancy) {
    push("vacancy_assigned", now, {
      vacancyId: nextVacancy,
      metadata: { fromVacancyId: previousVacancy, toVacancyId: nextVacancy },
    });
  }

  if (previous.base !== next.base) {
    push("base_changed", now, { fromBase: previous.base, toBase: next.base });
  }

  const previousSeniority = nullableString(previous.seniority);
  const nextSeniority = nullableString(next.seniority);
  if (previousSeniority !== nextSeniority) {
    push("seniority_changed", now, {
      seniorityId: nextSeniority,
      metadata: { fromSeniorityId: previousSeniority, toSeniorityId: nextSeniority },
    });
  }

  const previousSource = resolveSourceId(previous);
  const nextSource = resolveSourceId(next);
  if (previousSource !== nextSource) {
    push("source_changed", now, {
      sourceId: nextSource,
      metadata: { fromSourceId: previousSource, toSourceId: nextSource },
    });
  }

  return events;
}

export function buildArchiveEvent(
  candidate: Candidate,
  archived: boolean,
  actor: AnalyticsActor | undefined,
  now: string
): NewAnalyticsEvent {
  return buildEvent({
    entityKind: "candidate",
    entityId: candidate.id,
    eventType: archived ? "archived" : "restored",
    occurredAt: now,
    actor,
    overrides: {
      toStage: candidate.stage,
      toOwnerUserId: resolveOwnerIdentity(candidate).id,
      toBase: candidate.base,
      vacancyId: nullableString(candidate.vacancyId),
      departmentId: nullableString(candidate.departmentId),
      seniorityId: nullableString(candidate.seniority),
      sourceId: resolveSourceId(candidate),
      subject_snapshot: buildCandidateSubjectSnapshot(candidate),
    },
  });
}

export function buildPositionChangeEvents(
  previous: Position | null | undefined,
  next: Position,
  actor: AnalyticsActor | undefined,
  now: string
): NewAnalyticsEvent[] {
  const events: NewAnalyticsEvent[] = [];
  const base = {
    vacancyId: next.id,
    departmentId: nullableString(next.departmentId),
    subject_snapshot: buildPositionSubjectSnapshot(next),
  };

  if (!previous) {
    events.push(
      buildEvent({
        entityKind: "position",
        entityId: next.id,
        eventType: "position_created",
        occurredAt: nullableString(next.createdAt) ?? now,
        actor,
        overrides: { ...base, toStage: next.status },
      })
    );
  }

  if ((!previous || previous.status !== next.status) && next.status === "active") {
    events.push(
      buildEvent({
        entityKind: "position",
        entityId: next.id,
        eventType: "position_opened",
        occurredAt: nullableString(next.openedAt) ?? now,
        actor,
        overrides: { ...base, fromStage: previous?.status ?? null, toStage: next.status },
      })
    );
  }

  if ((!previous || previous.status !== next.status) && next.status === "closed") {
    events.push(
      buildEvent({
        entityKind: "position",
        entityId: next.id,
        eventType: "position_closed",
        occurredAt: nullableString(next.closedAt) ?? now,
        actor,
        overrides: { ...base, fromStage: previous?.status ?? null, toStage: next.status },
      })
    );
  }

  if (
    nullableString(next.filledAt) &&
    nullableString(next.filledAt) !== nullableString(previous?.filledAt)
  ) {
    events.push(
      buildEvent({
        entityKind: "position",
        entityId: next.id,
        eventType: "position_filled",
        occurredAt: nullableString(next.filledAt) ?? now,
        actor,
        overrides: base,
      })
    );
  }

  return events;
}
