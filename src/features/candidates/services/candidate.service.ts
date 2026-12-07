import type { QueryClient } from "@tanstack/react-query";

import { localCandidateApi } from "@/features/candidates/services/local-candidate-api.service";
import { localCandidateFileApi } from "@/features/candidates/services/local-candidate-file-api.service";
import { candidateKeys } from "@/features/candidates/constants/query-keys";
import type { Candidate, CandidateStage } from "@/features/candidates/types/candidate.types";
import type { CandidateInteraction } from "@/features/candidates/types/candidate-interaction.types";
import { useCandidateExtensionsStore } from "@/features/candidates/stores/candidate-extensions.store";
import { canAccessBase } from "@/features/candidates/utils/candidate-access";
import {
  ensureCandidateNameFields,
  resolveCandidateNameUpdate,
} from "@/features/candidates/utils/candidate-name";
import { sanitizeReferralUpdates } from "@/features/candidates/utils/referral-utils";
import {
  mergeCandidateExtensions,
  mergeCandidatesWithExtensions,
} from "@/features/candidates/utils/merge-candidate-extensions";
import { isPresentationMode } from "@/lib/demo/config";
import { canonicalizePhone } from "@/lib/duplicate-detection/normalize-phone";
import { isLocalSqliteDriver } from "@/lib/local-db/driver";
import {
  addDemoCandidate,
  getDemoCandidateById,
  getDemoCandidatesList,
  removeDemoCandidate,
  updateDemoCandidate,
} from "@/lib/demo/demo-data.provider";
import {
  removeCandidateFromCache,
  syncCandidateInCache,
  syncCandidateListCache,
} from "@/lib/demo/sync-query-cache";
import type { GetAllCandidatesOptions } from "@/lib/local-db/candidate-db.types";
import { DuplicateCandidateError } from "@/lib/repositories/errors/duplicate-candidate.error";
import { toDuplicateMatch } from "@/lib/duplicate-detection/duplicate-match";
import type { AddCandidateResult } from "@/lib/duplicate-detection/types";
import type { WorkflowActor } from "@/features/workflow/types/workflow.types";
import { getQueryClient } from "@/lib/query/query-client";

function formatCandidateCreateError(error: unknown): string {
  if (error && typeof error === "object") {
    const record = error as {
      message?: string;
      details?: string;
      hint?: string;
      code?: string;
    };
    return [record.message, record.details, record.hint, record.code]
      .filter(Boolean)
      .join(" | ");
  }

  if (error instanceof Error) {
    return error.message;
  }

  return String(error);
}

function duplicateToResult(error: DuplicateCandidateError): AddCandidateResult {
  return { success: false, duplicate: toDuplicateMatch(error.candidate) };
}

async function persistLocalDocuments(candidate: Candidate): Promise<Candidate> {
  if (!candidate.documents?.length) return candidate;

  const documents = await Promise.all(
    candidate.documents.map((document) => localCandidateFileApi.persistDocument(document))
  );

  return { ...candidate, documents };
}

/**
 * Persists an interaction both in the client cache (presentation mode and
 * immediate UI) and in the database. The actor never comes from the caller's
 * free-text input: it is resolved from the authenticated account upstream.
 */
export async function recordCandidateInteraction(
  interaction: CandidateInteraction
): Promise<CandidateInteraction> {
  if (isLocalSqliteDriver()) {
    await localCandidateApi.recordInteraction(interaction);
    const client = getQueryClient();
    await Promise.all([
      client.invalidateQueries({ queryKey: candidateKeys.list() }),
      client.invalidateQueries({ queryKey: candidateKeys.detail(interaction.candidateId) }),
    ]);
    return interaction;
  }

  useCandidateExtensionsStore.setState((state) => {
    const existing = state.extensions[interaction.candidateId] ?? {};
    const interactions = [...(existing.interactions ?? []), interaction];
    return {
      extensions: {
        ...state.extensions,
        [interaction.candidateId]: { ...existing, interactions },
      },
    };
  });

  const queryClient = getQueryClient();
  const cached = queryClient.getQueryData<Candidate[]>(candidateKeys.list());
  if (cached) {
    queryClient.setQueryData(
      candidateKeys.list(),
      cached.map((candidate) =>
        candidate.id === interaction.candidateId
          ? { ...candidate, interactions: [...(candidate.interactions ?? []), interaction] }
          : candidate
      )
    );
  }

  const cachedDetail = queryClient.getQueryData<Candidate>(candidateKeys.detail(interaction.candidateId));
  if (cachedDetail) {
    queryClient.setQueryData(candidateKeys.detail(interaction.candidateId), {
      ...cachedDetail,
      interactions: [...(cachedDetail.interactions ?? []), interaction],
    });
  }

  if (isLocalSqliteDriver()) {
    try {
      await localCandidateApi.recordInteraction(interaction);
    } catch (error) {
      console.error("[Service] Failed to persist candidate interaction:", error);
    }
  }

  return interaction;
}

export function invalidateCandidateQueries(client: QueryClient = getQueryClient()): void {
  if (isLocalSqliteDriver()) {
    void client.invalidateQueries({ queryKey: candidateKeys.all });
    return;
  }

  if (isPresentationMode()) {
    syncCandidateListCache(getDemoCandidatesList());
    return;
  }
  void client.invalidateQueries({ queryKey: candidateKeys.all });
}

export async function fetchAllCandidates(options: GetAllCandidatesOptions = {}) {
  if (isLocalSqliteDriver()) {
    return localCandidateApi.list(options);
  }

  if (isPresentationMode() && !isLocalSqliteDriver()) {
    return getDemoCandidatesList()
      .filter((candidate) => canAccessBase(candidate.base, options.allowedBaseIds ?? null))
      .map(ensureCandidateNameFields);
  }
  return localCandidateApi.list(options);
}

export async function fetchCandidateById(
  id: string,
  options: { allowedBaseIds?: string[] | null } = {}
) {
  const allowedBaseIds = options.allowedBaseIds ?? null;
  const candidate = isPresentationMode() && !isLocalSqliteDriver()
    ? getDemoCandidateById(id)
    : await localCandidateApi.getById(id);

  if (!candidate || !canAccessBase(candidate.base, allowedBaseIds)) {
    return null;
  }

  return isPresentationMode() && !isLocalSqliteDriver()
    ? mergeCandidateExtensions(candidate)
    : candidate;
}

export async function createCandidateRecord(
  candidate: Candidate,
  options?: { allowDuplicate?: boolean }
): Promise<AddCandidateResult> {
  const normalizedCandidate = ensureCandidateNameFields(candidate);

  if (isLocalSqliteDriver()) {
    try {
      const persistedDocuments = await persistLocalDocuments(normalizedCandidate);
      const created = await localCandidateApi.create(persistedDocuments, options?.allowDuplicate);
      syncCandidateInCache(created);
      invalidateCandidateQueries();
      return { success: true, candidate: created };
    } catch (error) {
      if (error instanceof DuplicateCandidateError) {
        return duplicateToResult(error);
      }
      throw error;
    }
  }

  if (isPresentationMode()) {
    if (!options?.allowDuplicate) {
      const duplicate = await findDuplicateCandidate(normalizedCandidate.phone);
      if (duplicate) {
        return { success: false, duplicate: toDuplicateMatch(duplicate) };
      }
    }

    const created = addDemoCandidate({
      ...normalizedCandidate,
      id: normalizedCandidate.id || `demo-c-${Date.now()}`,
    });
    const enriched = mergeCandidateExtensions(created);
    syncCandidateInCache(enriched);
    return { success: true, candidate: enriched };
  }

  try {
    const created = await localCandidateApi.create(
      normalizedCandidate,
      options?.allowDuplicate
    );

    const createdInteraction = normalizedCandidate.interactions?.find(
      (interaction) => interaction.type === "candidate_created"
    );
    if (createdInteraction) {
      await localCandidateApi.recordInteraction({
        ...createdInteraction,
        id: crypto.randomUUID(),
        candidateId: created.id,
      });
    }

    const enriched = mergeCandidateExtensions({
      ...created,
      duplicateOfCandidateId: options?.allowDuplicate
        ? normalizedCandidate.duplicateOfCandidateId
        : undefined,
      documents: normalizedCandidate.documents,
      fieldValues: normalizedCandidate.fieldValues,
      age: normalizedCandidate.age,
      district: normalizedCandidate.district,
      availableFrom: normalizedCandidate.availableFrom,
      experience: normalizedCandidate.experience,
      riskReason: normalizedCandidate.riskReason,
      riskReasons: normalizedCandidate.riskReasons,
      avatarColor: normalizedCandidate.avatarColor,
      avatarDataUrl: normalizedCandidate.avatarDataUrl,
      avatarUrl: normalizedCandidate.avatarUrl,
      referralId: normalizedCandidate.referralId,
      referralDepartment: normalizedCandidate.referralDepartment,
      referralNotes: normalizedCandidate.referralNotes,
      questionnaire: normalizedCandidate.questionnaire,
      poolStatus: normalizedCandidate.poolStatus,
      owner: normalizedCandidate.owner,
      importedAt: normalizedCandidate.importedAt,
      createdFrom: normalizedCandidate.createdFrom,
      birthDate: normalizedCandidate.birthDate,
      resumeUrl: normalizedCandidate.resumeUrl,
      importMeta: normalizedCandidate.importMeta,
    });

    useCandidateExtensionsStore.setState((state) => ({
      extensions: {
        ...state.extensions,
        [created.id]: {
          documents: normalizedCandidate.documents,
          timeline: normalizedCandidate.timeline,
          activityTimeline: normalizedCandidate.activityTimeline,
          automation: normalizedCandidate.automation,
          fieldValues: normalizedCandidate.fieldValues,
          age: normalizedCandidate.age,
          district: normalizedCandidate.district,
          availableFrom: normalizedCandidate.availableFrom,
          experience: normalizedCandidate.experience,
          riskReason: normalizedCandidate.riskReason,
          riskReasons: normalizedCandidate.riskReasons,
          avatarColor: normalizedCandidate.avatarColor,
          referralId: normalizedCandidate.referralId,
          referralDepartment: normalizedCandidate.referralDepartment,
          referralNotes: normalizedCandidate.referralNotes,
          duplicateOfCandidateId: enriched.duplicateOfCandidateId,
        },
      },
    }));

    invalidateCandidateQueries();
    return { success: true, candidate: enriched };
  } catch (error) {
    console.error("[Repository] createCandidateRecord error:", error);

    if (process.env.NODE_ENV === "development" && typeof window !== "undefined") {
      const { toast } = await import("sonner");
      toast.error(formatCandidateCreateError(error), {
        description: "See browser console for the full PostgreSQL error.",
        duration: 15000,
      });
    }

    if (error instanceof DuplicateCandidateError) {
      return duplicateToResult(error);
    }

    throw error;
  }
}

export async function updateCandidateRecord(
  id: string,
  updates: Partial<Candidate>,
  actor: WorkflowActor | undefined,
  previous: Candidate
): Promise<Candidate | undefined> {
  const normalizedPrevious = ensureCandidateNameFields(previous);
  const sanitizedUpdates = {
    ...sanitizeReferralUpdates(updates),
    ...resolveCandidateNameUpdate(updates, normalizedPrevious),
  };

  if (isLocalSqliteDriver()) {
    const persisted = await localCandidateApi.update(id, sanitizedUpdates, actor);
    syncCandidateInCache(persisted);
    invalidateCandidateQueries();
    return persisted;
  }

  const local = useCandidateExtensionsStore
    .getState()
    .applyLocalUpdate(id, sanitizedUpdates, actor, normalizedPrevious);

  if (isPresentationMode()) {
    const persisted = updateDemoCandidate(id, sanitizedUpdates);
    if (!persisted) {
      return undefined;
    }
    const enriched = mergeCandidateExtensions({ ...persisted, ...local });
    syncCandidateInCache(enriched);
    getQueryClient().setQueryData(candidateKeys.detail(id), enriched);
    return enriched;
  }

  const stageChanged =
    sanitizedUpdates.stage !== undefined && sanitizedUpdates.stage !== previous.stage;

  const persisted = stageChanged && sanitizedUpdates.stage
    ? await localCandidateApi.moveStage(id, sanitizedUpdates.stage, actor)
    : await localCandidateApi.update(id, sanitizedUpdates, actor);

  invalidateCandidateQueries();
  const enriched = mergeCandidateExtensions({ ...persisted, ...local });
  getQueryClient().setQueryData(candidateKeys.detail(id), enriched);

  return enriched;
}

export async function archiveCandidateRecord(id: string): Promise<Candidate | null> {
  if (isLocalSqliteDriver()) {
    const archived = await localCandidateApi.setArchived(id, true);
    invalidateCandidateQueries();
    return archived;
  }

  if (isPresentationMode()) {
    const candidate = getDemoCandidateById(id);
    if (!candidate) return null;
    const archived = updateDemoCandidate(id, { ...candidate, stage: "rejected" });
    if (!archived) return null;
    const enriched = mergeCandidateExtensions(archived);
    syncCandidateInCache(enriched);
    return enriched;
  }

  const archived = await localCandidateApi.setArchived(id, true);
  invalidateCandidateQueries();
  return archived ? mergeCandidateExtensions(archived) : null;
}

export async function deleteCandidateRecord(id: string): Promise<boolean> {
  if (isLocalSqliteDriver()) {
    const removed = await localCandidateApi.remove(id);
    if (removed) removeCandidateFromCache(id);
    invalidateCandidateQueries();
    return removed;
  }

  if (isPresentationMode()) {
    const removed = removeDemoCandidate(id);
    if (removed) {
      removeCandidateFromCache(id);
    }
    return removed;
  }

  const removed = await localCandidateApi.remove(id);
  invalidateCandidateQueries();
  return removed;
}

export async function restoreCandidateRecord(id: string): Promise<Candidate | null> {
  if (isLocalSqliteDriver()) {
    const restored = await localCandidateApi.setArchived(id, false);
    invalidateCandidateQueries();
    return restored;
  }

  if (isPresentationMode()) {
    const candidate = getDemoCandidateById(id);
    return candidate ? mergeCandidateExtensions(candidate) : null;
  }

  const restored = await localCandidateApi.setArchived(id, false);
  invalidateCandidateQueries();
  return restored ? mergeCandidateExtensions(restored) : null;
}

export async function findDuplicateCandidate(
  phone: string,
  excludeCandidateId?: string
): Promise<Candidate | null> {
  if (isLocalSqliteDriver()) {
    return localCandidateApi.findDuplicate(phone, excludeCandidateId);
  }

  if (isPresentationMode()) {
    const normalized = canonicalizePhone(phone);
    const match = getDemoCandidatesList().find((candidate) => {
      if (excludeCandidateId && candidate.id === excludeCandidateId) return false;
      return canonicalizePhone(candidate.phone) === normalized;
    });
    return match ?? null;
  }

  return localCandidateApi.findDuplicate(phone, excludeCandidateId);
}

export async function moveCandidateStageRecord(
  id: string,
  stage: CandidateStage,
  changedBy?: string
): Promise<Candidate> {
  if (isLocalSqliteDriver()) {
    const actor = changedBy
      ? {
          userId: changedBy,
          userName: changedBy,
          userInitials: changedBy.slice(0, 2).toUpperCase(),
          userAvatarColor: "bg-slate-500/15 text-slate-300",
        }
      : undefined;
    const moved = await localCandidateApi.moveStage(id, stage, actor);
    syncCandidateInCache(moved);
    invalidateCandidateQueries();
    return moved;
  }

  if (isPresentationMode()) {
    const previous = getDemoCandidateById(id);
    if (!previous) {
      throw new Error("Candidate not found");
    }
    const moved = updateDemoCandidate(id, { ...previous, stage })!;
    const enriched = mergeCandidateExtensions(moved);
    syncCandidateInCache(enriched);
    return enriched;
  }

  const actor: WorkflowActor | undefined = changedBy
    ? {
        userId: changedBy,
        userName: changedBy,
        userInitials: changedBy.slice(0, 2).toUpperCase(),
        userAvatarColor: "bg-slate-500/15 text-slate-300",
      }
    : undefined;
  const moved = await localCandidateApi.moveStage(id, stage, actor);
  invalidateCandidateQueries();
  return mergeCandidateExtensions(moved);
}

export function getCachedCandidates(): Candidate[] {
  const queries = getQueryClient().getQueriesData<Candidate[]>({
    queryKey: candidateKeys.lists(),
  });
  const byId = new Map<string, Candidate>();
  for (const [, candidates] of queries) {
    for (const candidate of candidates ?? []) {
      byId.set(candidate.id, candidate);
    }
  }

  if (byId.size > 0) {
    return mergeCandidatesWithExtensions([...byId.values()]);
  }

  if (isPresentationMode() && !isLocalSqliteDriver()) {
    return mergeCandidatesWithExtensions(getDemoCandidatesList());
  }

  return [];
}
