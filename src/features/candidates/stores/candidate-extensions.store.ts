import { create } from "zustand";
import { persist } from "zustand/middleware";

import { DEFAULT_AUTOMATION_STATE } from "@/features/candidates/constants/automation.constants";
import type { CandidateExtensionPatch } from "@/features/candidates/types/candidate-extension.types";
import { createAutomationAdapter } from "@/features/candidates/services/automation.service";
import { localCandidateApi } from "@/features/candidates/services/local-candidate-api.service";
import { localCandidateFileApi } from "@/features/candidates/services/local-candidate-file-api.service";
import {
  applyDocumentDelete,
  applyDocumentReplace,
  applyDocumentUpload,
  prepareReplaceDocument,
  prepareUploadDocument,
} from "@/features/candidates/services/candidate-documents.service";
import type {
  OnboardingInput,
  SecurityCheckInput,
} from "@/features/candidates/types/automation.types";
import type { ActivityTimelineEvent } from "@/features/candidates/types/activity-timeline.types";
import type {
  Candidate,
  CandidateDocument,
  CandidateStage,
  ReplaceCandidateDocumentInput,
  UploadCandidateDocumentInput,
} from "@/features/candidates/types/candidate.types";
import { applyCandidateExtensionUpdate } from "@/features/candidates/utils/candidate-extension-update";
import { normalizeCandidateDocument } from "@/features/candidates/utils/candidate-document-utils";
import type { WorkflowActor } from "@/features/workflow/types/workflow.types";
import {
  buildOnboardingActivityEvent,
  buildPipelineMovedActivityEvent,
  buildSecurityCheckActivityEvent,
  buildSecurityCheckApprovedActivityEvent,
  buildTaskCreatedActivityEvent,
  prependActivityTimelineEvent,
} from "@/features/candidates/utils/activity-timeline-events";
import {
  buildOnboardingTimelineEvent,
  buildSecurityCheckTimelineEvent,
  prependTimelineEvent,
} from "@/features/candidates/utils/automation-helpers";
import { moveCandidateStageRecord } from "@/features/candidates/services/candidate.service";
import { syncCandidateInCache } from "@/lib/demo/sync-query-cache";
import { getQueryClient } from "@/lib/query/query-client";
import { candidateKeys } from "@/features/candidates/constants/query-keys";
import { mergeCandidateExtensions } from "@/features/candidates/utils/merge-candidate-extensions";
import { clientPersistStorage } from "@/lib/storage/client-persist-storage";
import { STORAGE_KEYS } from "@/lib/storage/storage-keys";
import { isLocalSqliteDriver } from "@/lib/local-db/driver";

interface CandidateExtensionsStore {
  extensions: Record<string, CandidateExtensionPatch>;
  resetExtensions: () => void;
  ensureExtension: (id: string) => CandidateExtensionPatch;
  getExtension: (id: string) => CandidateExtensionPatch | undefined;
  mergeWithExtensions: (candidate: Candidate) => Candidate;
  applyLocalUpdate: (
    id: string,
    updates: Partial<Candidate>,
    actor: WorkflowActor | undefined,
    previous: Candidate
  ) => Candidate;
  appendActivityTimelineEvent: (id: string, event: ActivityTimelineEvent) => void;
  createSecurityCheck: (
    id: string,
    input: SecurityCheckInput,
    candidate: Candidate
  ) => Promise<{ jiraKey: string } | null>;
  approveSecurityCheck: (id: string, actor: string, candidate: Candidate) => Candidate | undefined;
  createOnboarding: (
    id: string,
    input: OnboardingInput,
    candidate: Candidate
  ) => Promise<{ jiraKey: string; subtasks: string[] } | null>;
  uploadDocument: (
    id: string,
    input: UploadCandidateDocumentInput,
    label: string,
    actor: WorkflowActor,
    candidate: Candidate
  ) => Promise<CandidateDocument | null>;
  replaceDocument: (
    id: string,
    input: ReplaceCandidateDocumentInput,
    actor: WorkflowActor,
    candidate: Candidate
  ) => Promise<CandidateDocument | null>;
  deleteDocument: (
    id: string,
    documentId: string,
    actor: WorkflowActor,
    candidate: Candidate
  ) => CandidateDocument | null;
}

function defaultExtension(): CandidateExtensionPatch {
  return {
    documents: [],
    timeline: [],
    activityTimeline: [],
    automation: { ...DEFAULT_AUTOMATION_STATE },
  };
}

function patchExtension(
  extensions: Record<string, CandidateExtensionPatch>,
  id: string,
  patch: CandidateExtensionPatch
): Record<string, CandidateExtensionPatch> {
  const current = extensions[id] ?? defaultExtension();
  return {
    ...extensions,
    [id]: {
      ...current,
      ...patch,
      automation: patch.automation ?? current.automation,
      documents: patch.documents ?? current.documents,
      timeline: patch.timeline ?? current.timeline,
      activityTimeline: patch.activityTimeline ?? current.activityTimeline,
    },
  };
}

async function persistServerExtension(
  id: string,
  patch: CandidateExtensionPatch
): Promise<void> {
  if (!isLocalSqliteDriver()) return;

  try {
    const updated = await localCandidateApi.patchExtension(id, patch);
    syncCandidateInCache(updated);
  } catch (error) {
    console.error("[CandidateExtensions] Failed to persist extension:", error);
  }
}

const automationAdapter = createAutomationAdapter(() => {
  const cached =
    getQueryClient().getQueryData<Candidate[]>(candidateKeys.list()) ?? [];
  return cached.map((candidate) => mergeCandidateExtensions(candidate));
});

export const useCandidateExtensionsStore = create<CandidateExtensionsStore>()(
  persist(
    (set, get) => ({
  extensions: {},

  resetExtensions: () => set({ extensions: {} }),

  ensureExtension: (id) => {
    const existing = get().extensions[id];
    if (existing) {
      return existing;
    }
    const created = defaultExtension();
    set((state) => ({ extensions: { ...state.extensions, [id]: created } }));
    return created;
  },

  getExtension: (id) => get().extensions[id],

  mergeWithExtensions: (candidate) => mergeCandidateExtensions(candidate),

  applyLocalUpdate: (id, updates, actor, previous) => {
    const result = applyCandidateExtensionUpdate(
      get().ensureExtension(id),
      updates,
      actor,
      previous
    );

    set((state) => ({
      extensions: patchExtension(state.extensions, id, result.patch),
    }));

    return result.candidate;
  },

  appendActivityTimelineEvent: (id, event) => {
    const ext = get().extensions[id] ?? defaultExtension();
    const activityTimeline = prependActivityTimelineEvent(ext.activityTimeline ?? [], event);

    set((state) => ({
      extensions: patchExtension(state.extensions, id, { activityTimeline }),
    }));
    void persistServerExtension(id, { activityTimeline });
  },

  createSecurityCheck: async (id, input, candidate) => {
    if (candidate.automation.securityCheck.status === "created") {
      return null;
    }

    const result = await automationAdapter.createSecurityCheckTask(id, input);
    const timelineEvent = buildSecurityCheckTimelineEvent(result.jiraKey, input, result.createdAt);
    const securityActivity = buildSecurityCheckActivityEvent(candidate, result.jiraKey, input);
    const taskActivity = buildTaskCreatedActivityEvent(candidate, result.jiraKey);

    const ext = get().ensureExtension(id);
    let activityTimeline = prependActivityTimelineEvent(ext.activityTimeline ?? [], taskActivity);
    activityTimeline = prependActivityTimelineEvent(activityTimeline, securityActivity);

    const nextStage: CandidateStage =
      candidate.stage === "applied" ||
      candidate.stage === "interview" ||
      candidate.stage === "hm_interview"
        ? "security_check"
        : candidate.stage;

    if (nextStage !== candidate.stage) {
      activityTimeline = prependActivityTimelineEvent(
        activityTimeline,
        buildPipelineMovedActivityEvent(candidate, candidate.stage, nextStage)
      );
    }

    const baseAutomation = isLocalSqliteDriver()
      ? candidate.automation
      : (ext.automation ?? DEFAULT_AUTOMATION_STATE);
    const extensionPatch: CandidateExtensionPatch = {
      activityTimeline,
      timeline: prependTimelineEvent(ext.timeline ?? [], timelineEvent),
      automation: {
        ...baseAutomation,
        securityCheck: {
          status: "created",
          jiraKey: result.jiraKey,
          securityBoard: input.securityBoard,
          description: input.description,
          createdAt: result.createdAt,
        },
      },
    };

    set((state) => ({
      extensions: patchExtension(state.extensions, id, extensionPatch),
    }));
    const persistence = persistServerExtension(id, extensionPatch);

    if (nextStage !== candidate.stage) {
      void persistence.then(() =>
        moveCandidateStageRecord(id, nextStage).then((moved) => {
          syncCandidateInCache(moved);
        })
      );
    }

    return { jiraKey: result.jiraKey };
  },

  approveSecurityCheck: (id, actor, candidate) => {
    if (candidate.automation.securityCheck.status !== "created") {
      return undefined;
    }

    const ext = get().ensureExtension(id);
    const nextStage: CandidateStage = "offer";
    let activityTimeline = prependActivityTimelineEvent(
      ext.activityTimeline ?? [],
      buildSecurityCheckApprovedActivityEvent(candidate, actor)
    );

    if (candidate.stage !== nextStage) {
      activityTimeline = prependActivityTimelineEvent(
        activityTimeline,
        buildPipelineMovedActivityEvent(candidate, candidate.stage, nextStage, actor)
      );
    }

    const baseAutomation = isLocalSqliteDriver()
      ? candidate.automation
      : (ext.automation ?? DEFAULT_AUTOMATION_STATE);
    const extensionPatch: CandidateExtensionPatch = {
      activityTimeline,
      automation: {
        ...baseAutomation,
        securityCheck: {
          ...(baseAutomation.securityCheck ?? { status: "pending" }),
          status: "approved",
        },
      },
    };

    set((state) => ({
      extensions: patchExtension(state.extensions, id, extensionPatch),
    }));
    void persistServerExtension(id, extensionPatch).then(() =>
      moveCandidateStageRecord(id, "offer").then((moved) => {
        syncCandidateInCache(moved);
      })
    );

    return { ...candidate, stage: nextStage, activityTimeline };
  },

  createOnboarding: async (id, input, candidate) => {
    if (candidate.automation.onboarding.status === "created") {
      return null;
    }

    const result = await automationAdapter.createOnboarding(id, input);
    const timelineEvent = buildOnboardingTimelineEvent(
      result.jiraKey,
      result.subtasks,
      input.startDate,
      result.createdAt
    );
    const onboardingActivity = buildOnboardingActivityEvent(
      candidate,
      result.jiraKey,
      result.subtasks.length
    );

    const ext = get().ensureExtension(id);

    const baseAutomation = isLocalSqliteDriver()
      ? candidate.automation
      : (ext.automation ?? DEFAULT_AUTOMATION_STATE);
    const extensionPatch: CandidateExtensionPatch = {
      timeline: prependTimelineEvent(ext.timeline ?? [], timelineEvent),
      activityTimeline: prependActivityTimelineEvent(
        ext.activityTimeline ?? [],
        onboardingActivity
      ),
      automation: {
        ...baseAutomation,
        onboarding: {
          status: "created",
          jiraKey: result.jiraKey,
          startDate: input.startDate,
          recruiter: input.recruiter,
          checklist: input.checklist,
          subtasks: result.subtasks,
          createdAt: result.createdAt,
        },
      },
    };

    set((state) => ({
      extensions: patchExtension(state.extensions, id, extensionPatch),
    }));
    await persistServerExtension(id, extensionPatch);

    return { jiraKey: result.jiraKey, subtasks: result.subtasks };
  },

  uploadDocument: async (id, input, label, actor, candidate) => {
    const document = isLocalSqliteDriver()
      ? await localCandidateFileApi.uploadFile(input, label)
      : await prepareUploadDocument(input, label);
    const ext = get().ensureExtension(id);
    const sourceDocuments = isLocalSqliteDriver()
      ? candidate.documents ?? []
      : (ext.documents ?? []);
    const withDoc = applyDocumentUpload(
      { ...candidate, documents: sourceDocuments },
      document,
      actor
    );

    const extensionPatch: CandidateExtensionPatch = {
      documents: withDoc.documents.map(normalizeCandidateDocument),
      timeline: withDoc.timeline,
      activityTimeline: withDoc.activityTimeline,
    };

    set((state) => ({
      extensions: patchExtension(state.extensions, id, extensionPatch),
    }));
    await persistServerExtension(id, extensionPatch);

    return document;
  },

  replaceDocument: async (id, input, actor, candidate) => {
    const ext = get().ensureExtension(id);
    const sourceDocuments = isLocalSqliteDriver()
      ? candidate.documents ?? []
      : (ext.documents ?? []);
    const existing = sourceDocuments.find((entry) => entry.id === input.documentId);
    if (!existing) {
      return null;
    }

    const document = isLocalSqliteDriver()
      ? await localCandidateFileApi.uploadFile(
          { ...input, type: existing.type },
          existing.label
        )
      : await prepareReplaceDocument(existing, input);
    const withDoc = applyDocumentReplace(
      { ...candidate, documents: sourceDocuments },
      document,
      actor
    );

    if (isLocalSqliteDriver()) {
      await localCandidateFileApi.deleteFile(existing.filePath);
    }

    const extensionPatch: CandidateExtensionPatch = {
      documents: withDoc.documents.map(normalizeCandidateDocument),
      timeline: withDoc.timeline,
      activityTimeline: withDoc.activityTimeline,
    };

    set((state) => ({
      extensions: patchExtension(state.extensions, id, extensionPatch),
    }));
    await persistServerExtension(id, extensionPatch);

    return document;
  },

  deleteDocument: (id, documentId, actor, candidate) => {
    const ext = get().ensureExtension(id);
    const sourceDocuments = isLocalSqliteDriver()
      ? candidate.documents ?? []
      : (ext.documents ?? []);
    const existing = sourceDocuments.find((entry) => entry.id === documentId);
    if (!existing) {
      return null;
    }

    const withDoc = applyDocumentDelete(
      { ...candidate, documents: sourceDocuments },
      existing,
      actor
    );

    const extensionPatch: CandidateExtensionPatch = {
      documents: withDoc.documents.map(normalizeCandidateDocument),
      timeline: withDoc.timeline,
      activityTimeline: withDoc.activityTimeline,
    };

    set((state) => ({
      extensions: patchExtension(state.extensions, id, extensionPatch),
    }));

    if (isLocalSqliteDriver()) {
      void localCandidateFileApi.deleteFile(existing.filePath);
    }
    void persistServerExtension(id, extensionPatch);

    return existing;
  },
    }),
    {
      name: STORAGE_KEYS.CANDIDATE_EXTENSIONS,
      storage: clientPersistStorage,
      skipHydration: true,
      partialize: (state) => ({ extensions: state.extensions }),
    }
  )
);
