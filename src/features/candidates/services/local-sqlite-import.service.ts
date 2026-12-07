"use client";

import { normalizeCandidateBaseIds } from "@/features/candidates/constants/candidate-bases";
import { localCandidateApi } from "@/features/candidates/services/local-candidate-api.service";
import { localCandidateFileApi } from "@/features/candidates/services/local-candidate-file-api.service";
import { localUserAccessApi } from "@/features/users/services/local-user-access-api.service";
import type { CandidateExtensionPatch } from "@/features/candidates/types/candidate-extension.types";
import type { Candidate } from "@/features/candidates/types/candidate.types";
import { isLocalSqliteDriver } from "@/lib/local-db/driver";
import { readStorageItem, writeStorageItem } from "@/lib/storage/local-storage";
import { STORAGE_KEYS } from "@/lib/storage/storage-keys";

interface ImportMarker {
  importedAt: string;
  inserted: number;
  skipped: number;
}

interface PresentationPersistShape<T> {
  state?: T;
}

function mergeBrowserExtension(
  candidate: Candidate,
  extension: CandidateExtensionPatch | undefined
): Candidate {
  if (!extension) return candidate;

  return {
    ...candidate,
    ...extension,
    documents: extension.documents ?? candidate.documents ?? [],
    timeline: extension.timeline ?? candidate.timeline ?? [],
    activityTimeline: extension.activityTimeline ?? candidate.activityTimeline ?? [],
    interactions: extension.interactions ?? candidate.interactions ?? [],
    automation: extension.automation ?? candidate.automation,
  };
}

/**
 * One-time bridge from the old browser-only storage. It runs only for the
 * local SQLite driver and never clears the browser copy, so the original data
 * remains recoverable if the import needs to be retried.
 */
export async function importBrowserCandidatesIntoSqlite(): Promise<void> {
  if (!isLocalSqliteDriver() || typeof window === "undefined") return;
  if (readStorageItem<ImportMarker | null>(STORAGE_KEYS.LOCAL_SQLITE_IMPORT, null)) return;

  const presentation = readStorageItem<
    PresentationPersistShape<{ candidates?: Candidate[] }> | null
  >(STORAGE_KEYS.PRESENTATION_DATA, null);
  const extensionData = readStorageItem<
    PresentationPersistShape<{ extensions?: Record<string, CandidateExtensionPatch> }> | null
  >(STORAGE_KEYS.CANDIDATE_EXTENSIONS, null);

  const candidates = presentation?.state?.candidates ?? [];
  const extensions = extensionData?.state?.extensions ?? {};

  const usersData = readStorageItem<
    PresentationPersistShape<{ users?: Array<{ id?: string; allowedBaseIds?: string[] }> }> | null
  >(STORAGE_KEYS.USERS, null);
  const grants: Record<string, string[] | null> = {};
  for (const user of usersData?.state?.users ?? []) {
    if (typeof user.id === "string") {
      // The server import endpoint skips users that already have a persisted grant.
      grants[user.id] = normalizeCandidateBaseIds(user.allowedBaseIds);
    }
  }
  if (Object.keys(grants).length > 0) {
    try {
      await localUserAccessApi.importBaseAccess(grants);
    } catch (error) {
      console.warn("[Local SQLite] Skipped base-access import:", error);
    }
  }

  if (candidates.length === 0) {
    writeStorageItem<ImportMarker>(STORAGE_KEYS.LOCAL_SQLITE_IMPORT, {
      importedAt: new Date().toISOString(),
      inserted: 0,
      skipped: 0,
    });
    return;
  }

  const merged = await Promise.all(
    candidates.map(async (candidate) => {
      const combined = mergeBrowserExtension(candidate, extensions[candidate.id]);
      if (!combined.documents?.length) return combined;

      const documents = await Promise.all(
        combined.documents.map((document) => localCandidateFileApi.persistDocument(document))
      );
      return { ...combined, documents };
    })
  );

  const result = await localCandidateApi.importFromBrowser(merged);
  writeStorageItem<ImportMarker>(STORAGE_KEYS.LOCAL_SQLITE_IMPORT, {
    importedAt: new Date().toISOString(),
    inserted: result.inserted,
    skipped: result.skipped,
  });
}
