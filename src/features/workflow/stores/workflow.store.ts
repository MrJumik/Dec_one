import { create } from "zustand";
import { persist } from "zustand/middleware";

import type { Candidate, CandidateStage } from "@/features/candidates/types/candidate.types";
import type {
  OnboardingInput,
  SecurityCheckInput,
} from "@/features/candidates/types/automation.types";
import type { CreateReferralInput, Referral } from "@/features/referrals/types/referral.types";
import type { AddCandidateResult } from "@/lib/duplicate-detection/types";
import type { Position } from "@/features/positions/types/position.types";
import type { Task } from "@/features/tasks/types/task.types";
import { workflowOrchestrator } from "@/features/workflow/services/workflow-orchestrator";
import type { WorkflowActor } from "@/features/workflow/types/workflow.types";
import { STORAGE_KEYS } from "@/lib/storage/storage-keys";
import { clientPersistStorage } from "@/lib/storage/client-persist-storage";

interface WorkflowStore {
  revision: number;
  lastUpdatedAt: number;
  bumpRevision: () => void;
  createCandidate: (
    candidate: Candidate,
    actor: WorkflowActor,
    options?: { allowDuplicate?: boolean }
  ) => Promise<AddCandidateResult>;
  updateCandidate: (
    id: string,
    updates: Partial<Candidate>,
    actor: WorkflowActor
  ) => Promise<Candidate | undefined>;
  updateCandidateStage: (
    id: string,
    stage: CandidateStage,
    actor: WorkflowActor
  ) => Promise<Candidate | undefined>;
  completeTask: (taskId: string, actor: WorkflowActor) => Task | undefined;
  createVacancy: (position: Position, actor: WorkflowActor) => void;
  updateVacancy: (
    id: string,
    updates: Partial<Position>,
    actor: WorkflowActor
  ) => Position | undefined;
  closeVacancy: (id: string, actor: WorkflowActor) => Position | undefined;
  startSecurityCheck: (
    candidateId: string,
    input: SecurityCheckInput,
    actor: WorkflowActor
  ) => Promise<{ jiraKey: string } | null>;
  approveSecurityCheck: (candidateId: string, actor: WorkflowActor) => Candidate | undefined;
  createOnboarding: (
    candidateId: string,
    input: OnboardingInput,
    actor: WorkflowActor
  ) => Promise<{ jiraKey: string; subtasks: string[] } | null>;
  createRecommendation: (input: CreateReferralInput, actor: WorkflowActor) => Referral;
  convertRecommendation: (
    referralId: string,
    candidate: Candidate,
    actor: WorkflowActor,
    options?: { allowDuplicate?: boolean }
  ) => Promise<AddCandidateResult>;
  archiveRecommendation: (referralId: string, actor: WorkflowActor) => Referral | undefined;
  restoreRecommendation: (referralId: string, actor: WorkflowActor) => Referral | undefined;
}

function bumpWorkflowRevision(): Pick<WorkflowStore, "revision" | "lastUpdatedAt"> {
  const now = Date.now();
  return {
    revision: now,
    lastUpdatedAt: now,
  };
}

export const useWorkflowStore = create<WorkflowStore>()(
  persist(
    (set) => ({
      revision: 0,
      lastUpdatedAt: 0,

      bumpRevision: () => {
        set(bumpWorkflowRevision());
      },

      createCandidate: async (candidate, actor, options) => {
        const result = await workflowOrchestrator.createCandidate(candidate, actor, options);
        if (result.success) {
          set(bumpWorkflowRevision());
        }
        return result;
      },

      updateCandidate: async (id, updates, actor) => {
        const updated = await workflowOrchestrator.updateCandidate(id, updates, actor);
        if (updated) {
          set(bumpWorkflowRevision());
        }
        return updated;
      },

      updateCandidateStage: async (id, stage, actor) => {
        const updated = await workflowOrchestrator.updateCandidateStage(id, stage, actor);
        if (updated) {
          set(bumpWorkflowRevision());
        }
        return updated;
      },

      completeTask: (taskId, actor) => {
        const task = workflowOrchestrator.completeTask(taskId, actor);
        set(bumpWorkflowRevision());
        return task;
      },

      createVacancy: (position, actor) => {
        workflowOrchestrator.createVacancy(position, actor);
        set(bumpWorkflowRevision());
      },

      updateVacancy: (id, updates, actor) => {
        const updated = workflowOrchestrator.updateVacancy(id, updates, actor);
        set(bumpWorkflowRevision());
        return updated;
      },

      closeVacancy: (id, actor) => {
        const updated = workflowOrchestrator.updateVacancy(id, { status: "closed" }, actor);
        set(bumpWorkflowRevision());
        return updated;
      },

      startSecurityCheck: async (candidateId, input, actor) => {
        const result = await workflowOrchestrator.startSecurityCheck(candidateId, input, actor);
        set(bumpWorkflowRevision());
        return result;
      },

      approveSecurityCheck: (candidateId, actor) => {
        const updated = workflowOrchestrator.approveSecurityCheck(candidateId, actor);
        set(bumpWorkflowRevision());
        return updated;
      },

      createOnboarding: async (candidateId, input, actor) => {
        const result = await workflowOrchestrator.createOnboarding(candidateId, input, actor);
        set(bumpWorkflowRevision());
        return result;
      },

      createRecommendation: (input, actor) => {
        const referral = workflowOrchestrator.createRecommendation(input, actor);
        set(bumpWorkflowRevision());
        return referral;
      },

      convertRecommendation: async (referralId, candidate, actor, options) => {
        const result = await workflowOrchestrator.convertRecommendation(
          referralId,
          candidate,
          actor,
          options
        );
        if (result.success) {
          set(bumpWorkflowRevision());
        }
        return result;
      },

      archiveRecommendation: (referralId, actor) => {
        const archived = workflowOrchestrator.archiveRecommendation(referralId, actor);
        set(bumpWorkflowRevision());
        return archived;
      },

      restoreRecommendation: (referralId, actor) => {
        const restored = workflowOrchestrator.restoreRecommendation(referralId, actor);
        set(bumpWorkflowRevision());
        return restored;
      },
    }),
    {
      name: STORAGE_KEYS.WORKFLOW,
      storage: clientPersistStorage,
      skipHydration: true,
      partialize: (state) => ({
        revision: state.revision,
        lastUpdatedAt: state.lastUpdatedAt,
      }),
    }
  )
);
