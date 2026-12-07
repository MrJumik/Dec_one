import { DEFAULT_AUTOMATION_STATE } from "@/features/candidates/constants/automation.constants";
import type { CandidateExtensionPatch } from "@/features/candidates/types/candidate-extension.types";
import type { Candidate } from "@/features/candidates/types/candidate.types";
import type { WorkflowActor } from "@/features/workflow/types/workflow.types";
import {
  buildPipelineMovedActivityEvent,
  buildReferralUpdatedActivityEvent,
  buildStatusUpdatedActivityEvent,
  prependActivityTimelineEvent,
} from "@/features/candidates/utils/activity-timeline-events";
import { prependTimelineEvent } from "@/features/candidates/utils/automation-helpers";
import { hasReferralFieldChanges, sanitizeReferralUpdates } from "@/features/candidates/utils/referral-utils";

export function hasRecruitmentStatusChange(
  current: Candidate,
  updates: Partial<Candidate>
): boolean {
  return (
    (updates.recruiter !== undefined && updates.recruiter !== current.recruiter) ||
    (updates.position !== undefined && updates.position !== current.position) ||
    (updates.risk !== undefined && updates.risk !== current.risk)
  );
}

function getInitialsFromName(fullName: string): string {
  return fullName
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

export interface CandidateExtensionUpdateResult {
  candidate: Candidate;
  patch: CandidateExtensionPatch;
}

/**
 * Shared projection of a candidate edit onto timeline/activity fields. Both the
 * browser extension store and the server-side SQLite driver use this helper so
 * an update produces the same history regardless of the active storage driver.
 */
export function applyCandidateExtensionUpdate(
  extension: CandidateExtensionPatch,
  updates: Partial<Candidate>,
  actor: WorkflowActor | undefined,
  previous: Candidate
): CandidateExtensionUpdateResult {
  const sanitizedUpdates = sanitizeReferralUpdates(updates);
  const actorName = actor?.userName ?? previous.recruiter;
  const stageChanged =
    sanitizedUpdates.stage !== undefined && sanitizedUpdates.stage !== previous.stage;

  let activityTimeline = extension.activityTimeline ?? [];
  let timeline = extension.timeline ?? [];
  const referralChanged = hasReferralFieldChanges(previous, sanitizedUpdates);

  if (stageChanged && sanitizedUpdates.stage) {
    activityTimeline = prependActivityTimelineEvent(
      activityTimeline,
      buildPipelineMovedActivityEvent(
        previous,
        previous.stage,
        sanitizedUpdates.stage,
        actorName
      )
    );
  } else if (hasRecruitmentStatusChange(previous, sanitizedUpdates)) {
    activityTimeline = prependActivityTimelineEvent(
      activityTimeline,
      buildStatusUpdatedActivityEvent({ ...previous, ...sanitizedUpdates }, actorName)
    );
  }

  let merged: Candidate = {
    ...previous,
    ...sanitizedUpdates,
    initials: sanitizedUpdates.fullName
      ? getInitialsFromName(sanitizedUpdates.fullName)
      : previous.initials,
    documents: extension.documents ?? [],
    timeline,
    activityTimeline,
    automation: extension.automation ?? { ...DEFAULT_AUTOMATION_STATE },
  };

  if (referralChanged) {
    const referralActivity = buildReferralUpdatedActivityEvent(previous, merged, actorName);
    activityTimeline = prependActivityTimelineEvent(activityTimeline, referralActivity);
    timeline = prependTimelineEvent(timeline, {
      id: `tl-ref-${Date.now()}`,
      title: "Referral Information Updated",
      description: referralActivity.description,
      date: new Date().toISOString().slice(0, 10),
    });
    merged = { ...merged, activityTimeline, timeline };
  }

  return {
    candidate: merged,
    patch: {
      activityTimeline: merged.activityTimeline,
      timeline: merged.timeline,
      initials: merged.initials,
      fieldValues: merged.fieldValues,
      duplicateOfCandidateId: merged.duplicateOfCandidateId,
    },
  };
}
