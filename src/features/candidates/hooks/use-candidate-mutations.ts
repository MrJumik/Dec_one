"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { candidateKeys } from "@/features/candidates/constants/query-keys";
import {
  archiveCandidateRecord,
  createCandidateRecord,
  deleteCandidateRecord,
  invalidateCandidateQueries,
  restoreCandidateRecord,
  updateCandidateRecord,
} from "@/features/candidates/services/candidate.service";
import type { Candidate } from "@/features/candidates/types/candidate.types";
import type { WorkflowActor } from "@/features/workflow/types/workflow.types";
import type { AddCandidateResult } from "@/lib/duplicate-detection/types";

export function useCreateCandidateMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      candidate,
      allowDuplicate,
    }: {
      candidate: Candidate;
      allowDuplicate?: boolean;
    }) => createCandidateRecord(candidate, { allowDuplicate }),
    onSuccess: () => {
      invalidateCandidateQueries(queryClient);
    },
  });
}

export function useUpdateCandidateMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      updates,
      actor,
      previous,
    }: {
      id: string;
      updates: Partial<Candidate>;
      actor?: WorkflowActor;
      previous: Candidate;
    }) => updateCandidateRecord(id, updates, actor, previous),
    onSuccess: (_data, variables) => {
      invalidateCandidateQueries(queryClient);
      void queryClient.invalidateQueries({
        queryKey: candidateKeys.detail(variables.id),
      });
    },
  });
}

export function useArchiveCandidateMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => archiveCandidateRecord(id),
    onSuccess: () => {
      invalidateCandidateQueries(queryClient);
    },
  });
}

export function useRestoreCandidateMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => restoreCandidateRecord(id),
    onSuccess: () => {
      invalidateCandidateQueries(queryClient);
    },
  });
}

export function useDeleteCandidateMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => deleteCandidateRecord(id),
    onSuccess: () => {
      invalidateCandidateQueries(queryClient);
    },
  });
}

export type { AddCandidateResult };
