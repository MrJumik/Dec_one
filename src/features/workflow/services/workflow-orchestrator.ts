import type { Candidate, CandidateStage } from "@/features/candidates/types/candidate.types";
import type {
  OnboardingInput,
  SecurityCheckInput,
} from "@/features/candidates/types/automation.types";
import { useCandidateExtensionsStore } from "@/features/candidates/stores/candidate-extensions.store";
import {
  createCandidateRecord,
  fetchCandidateById,
  getCachedCandidates,
  updateCandidateRecord,
} from "@/features/candidates/services/candidate.service";
import { mergeCandidateExtensions } from "@/features/candidates/utils/merge-candidate-extensions";
import { isPresentationMode } from "@/lib/demo/config";
import { getDemoCandidateById } from "@/lib/demo/demo-data.provider";
import {
  buildCandidateCreatedActivityEvent,
  buildCandidateHiredActivityEvent,
  buildTaskCompletedActivityEvent,
} from "@/features/candidates/utils/activity-timeline-events";
import type { CreateReferralInput, Referral } from "@/features/referrals/types/referral.types";
import type { AddCandidateResult } from "@/lib/duplicate-detection/types";
import { useReferralsStore } from "@/features/referrals/stores/referrals.store";
import type { Position } from "@/features/positions/types/position.types";
import { usePositionsStore } from "@/features/positions/stores/positions.store";
import type { Task } from "@/features/tasks/types/task.types";
import { useTasksStore } from "@/features/tasks/stores/tasks.store";
import {
  candidateHref,
  emitActivityFeedEvent,
  emitNotification,
  positionHref,
  taskHref,
} from "@/features/workflow/services/workflow-side-effects";
import type { WorkflowActor } from "@/features/workflow/types/workflow.types";
import { ROUTES } from "@/lib/constants/routes";

function getCandidate(id: string): Candidate | undefined {
  const cached = getCachedCandidates().find((candidate) => candidate.id === id);
  if (cached) {
    return cached;
  }

  if (isPresentationMode()) {
    const demo = getDemoCandidateById(id);
    return demo ? mergeCandidateExtensions(demo) : undefined;
  }

  return undefined;
}

async function resolveCandidateForUpdate(id: string): Promise<Candidate | undefined> {
  const cached = getCandidate(id);
  if (cached) {
    return cached;
  }

  try {
    return (await fetchCandidateById(id)) ?? undefined;
  } catch {
    return undefined;
  }
}

function handleCandidateHired(candidate: Candidate, actor: WorkflowActor): void {
  useCandidateExtensionsStore.getState().appendActivityTimelineEvent(
    candidate.id,
    buildCandidateHiredActivityEvent(candidate, actor.userName)
  );

  emitActivityFeedEvent({
    type: "candidate_hired",
    actor,
    action: "marked as hired",
    target: candidate.fullName,
    targetHref: candidateHref(candidate.id),
  });

  emitNotification({
    type: "new_candidate",
    category: "candidates",
    title: "Candidate Hired",
    description: `${candidate.fullName} was hired for ${candidate.position}.`,
    actionHref: candidateHref(candidate.id),
    actionLabel: "View profile",
  });
}

function handleStageChange(
  candidate: Candidate,
  previousStage: CandidateStage,
  nextStage: CandidateStage,
  actor: WorkflowActor
): void {
  if (nextStage === "hired") {
    handleCandidateHired(candidate, actor);
    return;
  }

  emitActivityFeedEvent({
    type: "candidate_status_changed",
    actor,
    action: `moved from ${previousStage.replace("_", " ")} to ${nextStage.replace("_", " ")}`,
    target: candidate.fullName,
    targetHref: candidateHref(candidate.id),
  });

  emitNotification({
    type: "new_candidate",
    category: "candidates",
    title: "Pipeline Updated",
    description: `${candidate.fullName} moved to ${nextStage.replace("_", " ")}.`,
    actionHref: candidateHref(candidate.id),
    actionLabel: "View candidate",
  });
}

export const workflowOrchestrator = {
  async createCandidate(
    candidate: Candidate,
    actor: WorkflowActor,
    options?: { allowDuplicate?: boolean }
  ): Promise<AddCandidateResult> {
    const result = await createCandidateRecord(candidate, {
      allowDuplicate: options?.allowDuplicate,
    });

    if (!result.success) {
      return result;
    }

    const created = result.candidate;

    useCandidateExtensionsStore.getState().appendActivityTimelineEvent(
      created.id,
      buildCandidateCreatedActivityEvent(created, actor.userName)
    );

    emitActivityFeedEvent({
      type: "candidate_created",
      actor,
      action: "added candidate",
      target: created.fullName,
      targetHref: candidateHref(created.id),
    });

    emitNotification({
      type: "new_candidate",
      category: "candidates",
      title: "New Candidate",
      description: `${created.fullName} was added to ${created.position}.`,
      actionHref: candidateHref(created.id),
      actionLabel: "View candidate",
    });

    return result;
  },

  async updateCandidate(
    id: string,
    updates: Partial<Candidate>,
    actor: WorkflowActor
  ): Promise<Candidate | undefined> {
    const previous = await resolveCandidateForUpdate(id);
    if (!previous) {
      return undefined;
    }

    const updated = await updateCandidateRecord(id, updates, actor, previous);
    if (!updated) {
      return undefined;
    }

    if (updates.stage && updates.stage !== previous.stage) {
      handleStageChange(previous, previous.stage, updates.stage, actor);
    } else if (
      updates.recruiter !== undefined ||
      updates.position !== undefined ||
      updates.risk !== undefined
    ) {
      emitActivityFeedEvent({
        type: "candidate_status_changed",
        actor,
        action: "updated candidate profile",
        target: updated.fullName,
        targetHref: candidateHref(updated.id),
      });
    }

    return updated;
  },

  async updateCandidateStage(
    id: string,
    stage: CandidateStage,
    actor: WorkflowActor
  ): Promise<Candidate | undefined> {
    return this.updateCandidate(id, { stage }, actor);
  },

  completeTask(taskId: string, actor: WorkflowActor): Task | undefined {
    const task = useTasksStore.getState().completeTask(taskId, actor.userName);
    if (!task) {
      return undefined;
    }

    emitActivityFeedEvent({
      type: "task_completed",
      actor,
      action: "completed task",
      target: task.title,
      targetHref: taskHref(task.id),
    });

    emitNotification({
      type: "task_completed",
      category: "tasks",
      title: "Task Completed",
      description: `"${task.title}" was marked complete.`,
      actionHref: ROUTES.TASKS,
      actionLabel: "View tasks",
    });

    if (task.candidateId) {
      const candidate = getCandidate(task.candidateId);
      if (candidate) {
        useCandidateExtensionsStore.getState().appendActivityTimelineEvent(
          candidate.id,
          buildTaskCompletedActivityEvent(candidate, task.title, actor.userName)
        );
      }
    }

    return task;
  },

  createVacancy(position: Position, actor: WorkflowActor): void {
    usePositionsStore.getState().addPosition(position);

    emitActivityFeedEvent({
      type: "vacancy_created",
      actor,
      action: "created vacancy",
      target: position.name,
      targetHref: positionHref(position.id),
    });

    emitNotification({
      type: "position_created",
      category: "system",
      title: "Vacancy Created",
      description: `${position.name} is now open for hiring.`,
      actionHref: positionHref(position.id),
      actionLabel: "View vacancy",
    });
  },

  updateVacancy(
    id: string,
    updates: Partial<Position>,
    actor: WorkflowActor
  ): Position | undefined {
    const previous = usePositionsStore.getState().getPosition(id);
    if (!previous) {
      return undefined;
    }

    const updated = usePositionsStore.getState().updatePosition(id, updates);
    if (!updated) {
      return undefined;
    }

    if (updates.status === "closed" && previous.status !== "closed") {
      emitActivityFeedEvent({
        type: "vacancy_closed",
        actor,
        action: "closed vacancy",
        target: updated.name,
        targetHref: positionHref(updated.id),
      });

      emitNotification({
        type: "position_closed",
        category: "system",
        title: "Vacancy Closed",
        description: `${updated.name} is no longer active.`,
        actionHref: positionHref(updated.id),
        actionLabel: "View vacancy",
      });
    }

    return updated;
  },

  async startSecurityCheck(
    candidateId: string,
    input: SecurityCheckInput,
    actor: WorkflowActor
  ): Promise<{ jiraKey: string } | null> {
    const candidate = getCandidate(candidateId);
    if (!candidate) {
      return null;
    }

    const result = await useCandidateExtensionsStore
      .getState()
      .createSecurityCheck(candidateId, input, candidate);
    if (!result) {
      return null;
    }

    emitActivityFeedEvent({
      type: "security_check_started",
      actor,
      action: "started security check",
      target: candidate.fullName,
      targetHref: candidateHref(candidate.id),
    });

    emitNotification({
      type: "security_check_requested",
      category: "candidates",
      title: "Security Check Started",
      description: `Security review initiated for ${candidate.fullName}.`,
      actionHref: candidateHref(candidate.id),
      actionLabel: "View candidate",
    });

    return result;
  },

  approveSecurityCheck(candidateId: string, actor: WorkflowActor): Candidate | undefined {
    const previous = getCandidate(candidateId);
    if (!previous) {
      return undefined;
    }

    const updated = useCandidateExtensionsStore
      .getState()
      .approveSecurityCheck(candidateId, actor.userName, previous);

    if (!updated) {
      return undefined;
    }

    emitActivityFeedEvent({
      type: "security_check_approved",
      actor,
      action: "approved security check",
      target: updated.fullName,
      targetHref: candidateHref(updated.id),
    });

    emitNotification({
      type: "security_check_completed",
      category: "candidates",
      title: "Security Check Approved",
      description: `${updated.fullName} cleared security review.`,
      actionHref: candidateHref(updated.id),
      actionLabel: "View candidate",
    });

    return updated;
  },

  async createOnboarding(
    candidateId: string,
    input: OnboardingInput,
    actor: WorkflowActor
  ): Promise<{ jiraKey: string; subtasks: string[] } | null> {
    const candidate = getCandidate(candidateId);
    if (!candidate) {
      return null;
    }

    const result = await useCandidateExtensionsStore
      .getState()
      .createOnboarding(candidateId, input, candidate);
    if (!result) {
      return null;
    }

    emitActivityFeedEvent({
      type: "onboarding_created",
      actor,
      action: "created onboarding",
      target: candidate.fullName,
      targetHref: candidateHref(candidate.id),
    });

    emitNotification({
      type: "onboarding_created",
      category: "candidates",
      title: "Onboarding Created",
      description: `Onboarding workflow started for ${candidate.fullName}.`,
      actionHref: candidateHref(candidate.id),
      actionLabel: "View candidate",
    });

    return result;
  },

  createRecommendation(input: CreateReferralInput, actor: WorkflowActor): Referral {
    const { referral, duplicateCandidateId } = useReferralsStore
      .getState()
      .createReferral(input, actor.userName);

    emitActivityFeedEvent({
      type: "recommendation_created",
      actor,
      action: "submitted recommendation",
      target: referral.candidateName,
      targetHref: ROUTES.APPLICATIONS,
    });

    emitNotification({
      type: "recommendation_created",
      category: "candidates",
      title: "New Recommendation",
      description: `${referral.candidateName} was recommended by ${referral.recommendedBy}.`,
      actionHref: ROUTES.APPLICATIONS,
      actionLabel: "View applications",
    });

    if (duplicateCandidateId) {
      const duplicate = getCandidate(duplicateCandidateId);
      emitActivityFeedEvent({
        type: "recommendation_duplicate_detected",
        actor,
        action: "detected duplicate recommendation",
        target: referral.candidateName,
        targetHref: duplicate ? candidateHref(duplicate.id) : ROUTES.APPLICATIONS,
      });

      emitNotification({
        type: "recommendation_duplicate_found",
        category: "candidates",
        title: "Duplicate Found",
        description: `${referral.candidateName} matches an existing candidate${duplicate ? `: ${duplicate.fullName}` : ""}.`,
        actionHref: duplicate ? candidateHref(duplicate.id) : ROUTES.APPLICATIONS,
        actionLabel: duplicate ? "Open candidate" : "View applications",
      });
    }

    return referral;
  },

  async convertRecommendation(
    referralId: string,
    candidate: Candidate,
    actor: WorkflowActor,
    options?: { allowDuplicate?: boolean }
  ): Promise<AddCandidateResult> {
    const referral = useReferralsStore.getState().getReferral(referralId);
    const enriched: Candidate = {
      ...candidate,
      source: "referral",
      referralId,
      referralEmployeeName: referral?.recommendedBy,
      referralDepartment: referral?.department,
      referralNotes: referral?.comment,
    };

    const result = await this.createCandidate(enriched, actor, {
      allowDuplicate: options?.allowDuplicate,
    });

    if (!result.success) {
      return result;
    }

    useReferralsStore.getState().markConverted(referralId, result.candidate.id, actor.userName);

    emitActivityFeedEvent({
      type: "recommendation_converted",
      actor,
      action: "converted recommendation",
      target: result.candidate.fullName,
      targetHref: candidateHref(result.candidate.id),
    });

    emitNotification({
      type: "recommendation_converted",
      category: "candidates",
      title: "Recommendation Converted",
      description: `${result.candidate.fullName} was added to the pipeline from a recommendation.`,
      actionHref: candidateHref(result.candidate.id),
      actionLabel: "View candidate",
    });

    return result;
  },

  archiveRecommendation(referralId: string, actor: WorkflowActor): Referral | undefined {
    return useReferralsStore.getState().archiveReferral(referralId, actor.userName);
  },

  restoreRecommendation(referralId: string, actor: WorkflowActor): Referral | undefined {
    const restored = useReferralsStore.getState().restoreReferral(referralId, actor.userName);
    if (restored) {
      emitActivityFeedEvent({
        type: "recommendation_created",
        actor,
        action: "restored recommendation",
        target: restored.candidateName,
        targetHref: ROUTES.APPLICATIONS,
      });
    }
    return restored;
  },

};
