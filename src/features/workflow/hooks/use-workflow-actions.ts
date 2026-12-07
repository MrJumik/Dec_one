"use client";

import { useMemo } from "react";

import { useAuth } from "@/features/auth/context/authentication-context";
import { useWorkflowStore } from "@/features/workflow/stores/workflow.store";
import type { WorkflowActor } from "@/features/workflow/types/workflow.types";

function getInitials(fullName: string): string {
  return fullName
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

export function useWorkflowActor(): WorkflowActor {
  const { user } = useAuth();

  return useMemo(
    () => ({
      userId: user?.id ?? "system",
      userName: user?.fullName ?? "System",
      userInitials: getInitials(user?.fullName ?? "System"),
      userAvatarColor: user?.avatarColor ?? "bg-primary",
    }),
    [user?.avatarColor, user?.fullName, user?.id]
  );
}

export function useWorkflowActions() {
  const actor = useWorkflowActor();

  const createCandidate = useWorkflowStore((state) => state.createCandidate);
  const updateCandidate = useWorkflowStore((state) => state.updateCandidate);
  const updateCandidateStage = useWorkflowStore((state) => state.updateCandidateStage);
  const completeTask = useWorkflowStore((state) => state.completeTask);
  const createVacancy = useWorkflowStore((state) => state.createVacancy);
  const updateVacancy = useWorkflowStore((state) => state.updateVacancy);
  const closeVacancy = useWorkflowStore((state) => state.closeVacancy);
  const startSecurityCheck = useWorkflowStore((state) => state.startSecurityCheck);
  const approveSecurityCheck = useWorkflowStore((state) => state.approveSecurityCheck);
  const createOnboarding = useWorkflowStore((state) => state.createOnboarding);
  const createRecommendation = useWorkflowStore((state) => state.createRecommendation);
  const convertRecommendation = useWorkflowStore((state) => state.convertRecommendation);
  const archiveRecommendation = useWorkflowStore((state) => state.archiveRecommendation);
  const restoreRecommendation = useWorkflowStore((state) => state.restoreRecommendation);

  return useMemo(
    () => ({
      actor,
      createCandidate: (
        candidate: Parameters<typeof createCandidate>[0],
        options?: { allowDuplicate?: boolean }
      ) => createCandidate(candidate, actor, options),
      updateCandidate: (
        id: string,
        updates: Parameters<typeof updateCandidate>[1]
      ) => updateCandidate(id, updates, actor),
      updateCandidateStage: (id: string, stage: Parameters<typeof updateCandidateStage>[1]) =>
        updateCandidateStage(id, stage, actor),
      completeTask: (taskId: string) => completeTask(taskId, actor),
      createVacancy: (position: Parameters<typeof createVacancy>[0]) =>
        createVacancy(position, actor),
      updateVacancy: (id: string, updates: Parameters<typeof updateVacancy>[1]) =>
        updateVacancy(id, updates, actor),
      closeVacancy: (id: string) => closeVacancy(id, actor),
      startSecurityCheck: (
        candidateId: string,
        input: Parameters<typeof startSecurityCheck>[1]
      ) => startSecurityCheck(candidateId, input, actor),
      approveSecurityCheck: (candidateId: string) => approveSecurityCheck(candidateId, actor),
      createOnboarding: (
        candidateId: string,
        input: Parameters<typeof createOnboarding>[1]
      ) => createOnboarding(candidateId, input, actor),
      createRecommendation: (input: Parameters<typeof createRecommendation>[0]) =>
        createRecommendation(input, actor),
      convertRecommendation: (
        referralId: string,
        candidate: Parameters<typeof convertRecommendation>[1],
        options?: { allowDuplicate?: boolean }
      ) => convertRecommendation(referralId, candidate, actor, options),
      archiveRecommendation: (referralId: string) => archiveRecommendation(referralId, actor),
      restoreRecommendation: (referralId: string) => restoreRecommendation(referralId, actor),
    }),
    [
      actor,
      approveSecurityCheck,
      archiveRecommendation,
      restoreRecommendation,
      closeVacancy,
      completeTask,
      convertRecommendation,
      createCandidate,
      createOnboarding,
      createRecommendation,
      createVacancy,
      startSecurityCheck,
      updateCandidate,
      updateCandidateStage,
      updateVacancy,
    ]
  );
}
