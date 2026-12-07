import type { Candidate } from "@/features/candidates/types/candidate.types";
import { ensureCandidateNameFields } from "@/features/candidates/utils/candidate-name";
import { useCandidateExtensionsStore } from "@/features/candidates/stores/candidate-extensions.store";
import { DEFAULT_AUTOMATION_STATE } from "@/features/candidates/constants/automation.constants";
import { isLocalSqliteDriver } from "@/lib/local-db/driver";

export function mergeCandidateExtensions(candidate: Candidate): Candidate {
  const normalized = ensureCandidateNameFields(candidate);

  // With the server-authoritative SQLite driver the full payload, including
  // extension fields, is already stored in SQLite. Browser extension state
  // must not override it after a reload or on another device.
  if (isLocalSqliteDriver()) {
    return {
      ...normalized,
      documents: normalized.documents ?? [],
      timeline: normalized.timeline ?? [],
      activityTimeline: normalized.activityTimeline ?? [],
      interactions: normalized.interactions ?? [],
      automation: normalized.automation ?? { ...DEFAULT_AUTOMATION_STATE },
    };
  }

  const extension = useCandidateExtensionsStore.getState().getExtension(normalized.id);

  if (!extension) {
    return {
      ...normalized,
      documents: normalized.documents ?? [],
      timeline: normalized.timeline ?? [],
      activityTimeline: normalized.activityTimeline ?? [],
      interactions: normalized.interactions ?? [],
      automation: normalized.automation ?? { ...DEFAULT_AUTOMATION_STATE },
    };
  }

  return {
    ...normalized,
    ...extension,
    documents: extension.documents ?? normalized.documents ?? [],
    timeline: extension.timeline ?? normalized.timeline ?? [],
    activityTimeline: extension.activityTimeline ?? normalized.activityTimeline ?? [],
    interactions: extension.interactions ?? normalized.interactions ?? [],
    automation: extension.automation ?? normalized.automation ?? { ...DEFAULT_AUTOMATION_STATE },
  };
}

export function mergeCandidatesWithExtensions(candidates: Candidate[]): Candidate[] {
  return candidates.map(mergeCandidateExtensions);
}
