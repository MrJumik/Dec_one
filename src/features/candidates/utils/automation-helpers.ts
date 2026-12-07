import { format } from "date-fns";

import { ONBOARDING_SUBTASK_LABELS } from "@/features/candidates/constants/automation.constants";
import type { Candidate, CandidateTimelineEvent } from "@/features/candidates/types/candidate.types";
import type {
  OnboardingChecklist,
  SecurityCheckInput,
} from "@/features/candidates/types/automation.types";

function countCreatedSecurityChecks(candidates: Candidate[]): number {
  return candidates.filter(
    (candidate) => candidate.automation.securityCheck.status === "created"
  ).length;
}

function countCreatedOnboardings(candidates: Candidate[]): number {
  return candidates.filter(
    (candidate) => candidate.automation.onboarding.status === "created"
  ).length;
}

function generateSecurityCheckKey(candidates: Candidate[]): string {
  const next = countCreatedSecurityChecks(candidates) + 1;
  return `SB-${String(next).padStart(3, "0")}`;
}

function generateOnboardingKey(candidates: Candidate[]): string {
  const next = countCreatedOnboardings(candidates) + 1;
  return `ONB-${String(next).padStart(3, "0")}`;
}

function generateOnboardingSubtasks(
  jiraKey: string,
  checklist: OnboardingChecklist
): string[] {
  const entries = Object.entries(checklist).filter(([, enabled]) => enabled);
  return entries.map(
    ([key], index) =>
      `${jiraKey}-${index + 1} (${ONBOARDING_SUBTASK_LABELS[key as keyof OnboardingChecklist]})`
  );
}

function buildSecurityCheckTimelineEvent(
  jiraKey: string,
  input: SecurityCheckInput,
  date: string
): CandidateTimelineEvent {
  return {
    id: `tl-auto-sb-${Date.now()}`,
    title: "Security Check Task Created",
    description: `Jira task ${jiraKey} created on ${input.securityBoard}. Pending Make automation sync.`,
    date,
  };
}

function buildOnboardingTimelineEvent(
  jiraKey: string,
  subtasks: string[],
  startDate: string,
  date: string
): CandidateTimelineEvent {
  const subtaskSummary =
    subtasks.length > 0 ? subtasks.join(", ") : "No subtasks selected";

  return {
    id: `tl-auto-onb-${Date.now()}`,
    title: "Onboarding Created",
    description: `Jira epic ${jiraKey} created (start ${startDate}). Subtasks: ${subtaskSummary}.`,
    date,
  };
}

function prependTimelineEvent(
  events: CandidateTimelineEvent[],
  event: CandidateTimelineEvent
): CandidateTimelineEvent[] {
  return [event, ...events].sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
  );
}

function formatAutomationDate(date = new Date()): string {
  return format(date, "yyyy-MM-dd");
}

export {
  buildOnboardingTimelineEvent,
  buildSecurityCheckTimelineEvent,
  formatAutomationDate,
  generateOnboardingKey,
  generateOnboardingSubtasks,
  generateSecurityCheckKey,
  prependTimelineEvent,
};
