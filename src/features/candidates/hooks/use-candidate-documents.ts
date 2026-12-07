"use client";

import { useCallback, useMemo } from "react";

import { useCandidate } from "@/features/candidates/hooks/use-candidates";
import { useCandidateExtensionsStore } from "@/features/candidates/stores/candidate-extensions.store";
import type {
  CandidateDocumentType,
  ReplaceCandidateDocumentInput,
  UploadCandidateDocumentInput,
} from "@/features/candidates/types/candidate.types";
import { useWorkflowActor } from "@/features/workflow/hooks/use-workflow-actions";

export function useCandidateDocuments(candidateId: string) {
  const actor = useWorkflowActor();
  const { candidate } = useCandidate(candidateId);
  const uploadDocument = useCandidateExtensionsStore((state) => state.uploadDocument);
  const replaceDocument = useCandidateExtensionsStore((state) => state.replaceDocument);
  const deleteDocument = useCandidateExtensionsStore((state) => state.deleteDocument);

  const documents = useMemo(
    () => candidate?.documents ?? [],
    [candidate?.documents]
  );

  const upload = useCallback(
    async (input: UploadCandidateDocumentInput, label: string) => {
      if (!candidate) {
        return null;
      }
      return uploadDocument(candidateId, input, label, actor, candidate);
    },
    [actor, candidate, candidateId, uploadDocument]
  );

  const replace = useCallback(
    async (input: ReplaceCandidateDocumentInput) => {
      if (!candidate) {
        return null;
      }
      return replaceDocument(candidateId, input, actor, candidate);
    },
    [actor, candidate, candidateId, replaceDocument]
  );

  const remove = useCallback(
    (documentId: string) => {
      if (!candidate) {
        return null;
      }
      return deleteDocument(candidateId, documentId, actor, candidate);
    },
    [actor, candidate, candidateId, deleteDocument]
  );

  const usedTypes = useMemo(
    () => new Set(documents.map((document) => document.type)),
    [documents]
  );

  const availableUploadTypes = useCallback(
    (excludeReplaceType?: CandidateDocumentType) => {
      return documents
        .map((document) => document.type)
        .filter((type) => type !== excludeReplaceType);
    },
    [documents]
  );

  return {
    candidate,
    documents,
    usedTypes,
    availableUploadTypes,
    upload,
    replace,
    remove,
    actor,
  };
}
