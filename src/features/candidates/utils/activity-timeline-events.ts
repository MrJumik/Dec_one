import { format } from "date-fns";

import { ACTIVITY_TIMELINE_EVENT_CONFIG } from "@/features/candidates/constants/activity-timeline-config";
import { stageConfig } from "@/features/candidates/constants/stage-display";
import type {
  ActivityTimelineEvent,
  ActivityTimelineEventType,
} from "@/features/candidates/types/activity-timeline.types";
import type { Candidate, CandidateStage } from "@/features/candidates/types/candidate.types";
import type { SecurityCheckInput } from "@/features/candidates/types/automation.types";
import { buildReferralChangeDescription } from "@/features/candidates/utils/referral-utils";

function formatActivityTime(date = new Date()): string {
  return format(date, "hh:mm a");
}

function formatActivityDate(date = new Date()): string {
  return format(date, "yyyy-MM-dd");
}

function createActivityEvent(
  type: ActivityTimelineEventType,
  title: string,
  description: string,
  user: string,
  date = formatActivityDate(),
  time = formatActivityTime()
): ActivityTimelineEvent {
  return {
    id: `activity-live-${type}-${Date.now()}`,
    type,
    title,
    description,
    date,
    time,
    user,
    tone: ACTIVITY_TIMELINE_EVENT_CONFIG[type].tone,
  };
}

function buildSecurityCheckActivityEvent(
  candidate: Candidate,
  jiraKey: string,
  input: SecurityCheckInput,
  actor = candidate.recruiter
): ActivityTimelineEvent {
  return createActivityEvent(
    "security_check_requested",
    "Security Check Requested",
    `Jira task ${jiraKey} created on ${input.securityBoard}. ${input.description}`,
    actor
  );
}

function buildTaskCompletedActivityEvent(
  candidate: Candidate,
  taskTitle: string,
  actor: string
): ActivityTimelineEvent {
  return createActivityEvent(
    "task_completed",
    "Task Completed",
    `"${taskTitle}" completed for ${candidate.fullName}.`,
    actor
  );
}

function buildTaskCreatedActivityEvent(
  candidate: Candidate,
  jiraKey: string,
  actor = candidate.recruiter
): ActivityTimelineEvent {
  return createActivityEvent(
    "task_created",
    "Task Created",
    `Recruitment task ${jiraKey} created for ${candidate.fullName}.`,
    actor
  );
}

function buildOnboardingActivityEvent(
  candidate: Candidate,
  jiraKey: string,
  subtaskCount: number,
  actor = candidate.recruiter
): ActivityTimelineEvent {
  return createActivityEvent(
    "onboarding_created",
    "Onboarding Created",
    `Onboarding workflow ${jiraKey} launched with ${subtaskCount} subtask${subtaskCount === 1 ? "" : "s"}.`,
    actor
  );
}

function getStageLabel(stage: CandidateStage | string | undefined): string {
  if (!stage) return "Unknown";
  return stageConfig[stage as CandidateStage]?.label ?? String(stage);
}

function buildPipelineMovedActivityEvent(
  candidate: Candidate,
  fromStage: CandidateStage,
  toStage: CandidateStage,
  actor = candidate.recruiter
): ActivityTimelineEvent {
  return createActivityEvent(
    "pipeline_moved",
    "Pipeline Stage Updated",
    `Moved from ${getStageLabel(fromStage)} to ${getStageLabel(toStage)}.`,
    actor
  );
}

function buildStatusUpdatedActivityEvent(
  candidate: Candidate,
  actor = candidate.recruiter
): ActivityTimelineEvent {
  return createActivityEvent(
    "status_updated",
    "Status Updated",
    `Recruitment profile updated for ${candidate.fullName} (${candidate.position}).`,
    actor
  );
}

function buildSecurityCheckApprovedActivityEvent(
  candidate: Candidate,
  actor = candidate.recruiter
): ActivityTimelineEvent {
  return createActivityEvent(
    "security_check_approved",
    "Security Check Approved",
    `${candidate.fullName} cleared security review and moved to offer stage.`,
    actor
  );
}

function buildCandidateCreatedActivityEvent(
  candidate: Candidate,
  actor = candidate.recruiter
): ActivityTimelineEvent {
  return createActivityEvent(
    "candidate_created",
    "Candidate Created",
    `${candidate.fullName} added to ${candidate.position} pipeline.`,
    actor
  );
}

function buildReferralUpdatedActivityEvent(
  previous: Candidate,
  candidate: Candidate,
  actor: string
): ActivityTimelineEvent {
  return createActivityEvent(
    "referral_updated",
    "Referral Information Updated",
    buildReferralChangeDescription(previous, candidate),
    actor
  );
}

function buildCandidateHiredActivityEvent(
  candidate: Candidate,
  actor = candidate.recruiter
): ActivityTimelineEvent {
  return createActivityEvent(
    "candidate_hired",
    "Candidate Hired",
    `${candidate.fullName} marked as hired for ${candidate.position}.`,
    actor
  );
}

function buildAssignedActivityEvent(
  candidate: Candidate,
  ownerName: string,
): ActivityTimelineEvent {
  return createActivityEvent(
    "recruiter_assigned",
    "Taken into Work",
    `${ownerName} took ${candidate.fullName} from the candidate pool.`,
    ownerName,
  );
}

function prependActivityTimelineEvent(
  events: ActivityTimelineEvent[],
  event: ActivityTimelineEvent
): ActivityTimelineEvent[] {
  return [event, ...events];
}

export {
  buildAssignedActivityEvent,
  buildCandidateCreatedActivityEvent,
  buildCandidateHiredActivityEvent,
  buildOnboardingActivityEvent,
  buildPipelineMovedActivityEvent,
  buildReferralUpdatedActivityEvent,
  buildSecurityCheckActivityEvent,
  buildSecurityCheckApprovedActivityEvent,
  buildStatusUpdatedActivityEvent,
  buildTaskCompletedActivityEvent,
  buildTaskCreatedActivityEvent,
  createActivityEvent,
  prependActivityTimelineEvent,
};
