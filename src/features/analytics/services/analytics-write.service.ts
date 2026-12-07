import type { Candidate } from "@/features/candidates/types/candidate.types";
import type { Position } from "@/features/positions/types/position.types";

import {
  insertAnalyticsEvents,
  isAnalyticsPersistenceEnabled,
  upsertCandidateAnalytics,
  upsertPositionAnalytics,
} from "@/features/analytics/services/analytics-event-db";
import {
  buildArchiveEvent,
  buildCandidateChangeEvents,
  buildCandidateCreationEvent,
  buildPositionChangeEvents,
} from "@/features/analytics/utils/analytics-event-builder";
import {
  applyPositionLifecycleTimestamps,
  buildCandidateAnalyticsSnapshot,
  buildPositionAnalyticsSnapshot,
  nullableString,
} from "@/features/analytics/utils/analytics-values";
import type { AnalyticsActor } from "@/features/analytics/types/analytics.types";

/**
 * Stage timestamps are derived only from an actual stage transition. A legacy
 * candidate that is merely edited keeps its missing timestamps missing.
 */
export function applyCandidateLifecycleTimestamps(
  previous: Candidate | null | undefined,
  next: Candidate,
  now: string
): Candidate {
  const updated = { ...next };
  const stageChanged = previous ? previous.stage !== next.stage : true;

  if (!stageChanged) return updated;

  if (next.stage === "offer" && !nullableString(next.offerSentAt)) {
    updated.offerSentAt = now;
  }
  if (next.stage === "hired") {
    if (!nullableString(next.offerAcceptedAt)) updated.offerAcceptedAt = now;
    if (!nullableString(next.hiredAt)) updated.hiredAt = now;
  }

  return updated;
}

export async function recordCandidateCreated(
  candidate: Candidate,
  actor?: AnalyticsActor | null
): Promise<void> {
  if (!isAnalyticsPersistenceEnabled()) return;

  await Promise.all([
    insertAnalyticsEvents([buildCandidateCreationEvent(candidate, actor)]),
    upsertCandidateAnalytics(buildCandidateAnalyticsSnapshot(candidate, new Date().toISOString())),
  ]);
}

export async function recordCandidateMutation(
  previous: Candidate,
  next: Candidate,
  actor: AnalyticsActor | undefined,
  now: string
): Promise<void> {
  if (!isAnalyticsPersistenceEnabled()) return;

  await Promise.all([
    insertAnalyticsEvents(buildCandidateChangeEvents(previous, next, actor, now)),
    upsertCandidateAnalytics(buildCandidateAnalyticsSnapshot(next, now)),
  ]);
}

export async function recordCandidateArchive(
  candidate: Candidate,
  archived: boolean,
  actor: AnalyticsActor | undefined,
  now: string
): Promise<void> {
  if (!isAnalyticsPersistenceEnabled()) return;

  await Promise.all([
    insertAnalyticsEvents([buildArchiveEvent(candidate, archived, actor, now)]),
    upsertCandidateAnalytics(buildCandidateAnalyticsSnapshot(candidate, now)),
  ]);
}

/** Adds lifecycle timestamps before the position payload is persisted. */
export function preparePositionMutation(
  previous: Position | null | undefined,
  incoming: Position,
  now: string
): Position {
  return applyPositionLifecycleTimestamps(incoming, previous, now);
}

/**
 * Records position events after the payload is persisted. The caller supplies
 * the previously persisted record so events are emitted only on real changes.
 */
export async function recordPositionMutation(
  previous: Position | null | undefined,
  next: Position,
  actor: AnalyticsActor | undefined,
  now: string
): Promise<void> {
  if (!isAnalyticsPersistenceEnabled()) return;

  await Promise.all([
    insertAnalyticsEvents(buildPositionChangeEvents(previous, next, actor, now)),
    upsertPositionAnalytics(buildPositionAnalyticsSnapshot(next, now)),
  ]);
}
