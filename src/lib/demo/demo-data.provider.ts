import type { CandidateInteraction } from "@/features/candidates/types/candidate-interaction.types";
import type { Candidate } from "@/features/candidates/types/candidate.types";
import { useCandidateExtensionsStore } from "@/features/candidates/stores/candidate-extensions.store";
import { usePresentationDataStore } from "@/lib/demo/stores/presentation-data.store";

function mergeInteractions(
  extensionInteractions: CandidateInteraction[] | undefined,
  candidateInteractions: CandidateInteraction[] | undefined
): CandidateInteraction[] | undefined {
  if (!extensionInteractions) return candidateInteractions;
  if (!candidateInteractions) return extensionInteractions;

  const byId = new Map(extensionInteractions.map((entry) => [entry.id, entry]));
  for (const entry of candidateInteractions) {
    if (!byId.has(entry.id)) {
      byId.set(entry.id, entry);
    }
  }
  return Array.from(byId.values());
}

function seedCandidateExtensions(candidates: Candidate[]): void {
  useCandidateExtensionsStore.setState((state) => {
    const extensions = { ...state.extensions };

    for (const candidate of candidates) {
      extensions[candidate.id] = {
        ...extensions[candidate.id],
        documents: candidate.documents,
        timeline: candidate.timeline,
        activityTimeline: candidate.activityTimeline,
        automation: candidate.automation,
        fieldValues: candidate.fieldValues,
        age: candidate.age,
        district: candidate.district,
        availableFrom: candidate.availableFrom,
        experience: candidate.experience,
        riskReason: candidate.riskReason,
        riskReasons: candidate.riskReasons,
        avatarColor: candidate.avatarColor,
        referralId: candidate.referralId,
        referralDepartment: candidate.referralDepartment,
        referralNotes: candidate.referralNotes,
        interactions: mergeInteractions(
          extensions[candidate.id]?.interactions,
          candidate.interactions
        ),
      };
    }

    return { extensions };
  });
}

export function seedCandidateExtensionsIfEmpty(candidates: Candidate[]): void {
  const { extensions } = useCandidateExtensionsStore.getState();
  if (Object.keys(extensions).length > 0) {
    return;
  }

  seedCandidateExtensions(candidates);
}

export function getDemoCandidatesList(): Candidate[] {
  return usePresentationDataStore.getState().candidates;
}

export function getDemoCandidateById(id: string): Candidate | null {
  return usePresentationDataStore.getState().getCandidateById(id);
}

export function addDemoCandidate(candidate: Candidate): Candidate {
  const created = usePresentationDataStore.getState().addCandidate(candidate);
  seedCandidateExtensions([created]);
  return created;
}

export function updateDemoCandidate(
  id: string,
  updates: Partial<Candidate>
): Candidate | null {
  const updated = usePresentationDataStore.getState().updateCandidate(id, updates);
  if (updated) {
    seedCandidateExtensions([updated]);
  }
  return updated;
}

export function removeDemoCandidate(id: string): boolean {
  return usePresentationDataStore.getState().removeCandidate(id);
}

export function getDemoCandidatesSnapshot(): Candidate[] {
  return [...getDemoCandidatesList()];
}

export {
  getDemoApplications,
  getDemoApplicationById,
  updateDemoApplication,
  takeDemoApplicationIntoWork,
} from "@/lib/demo/demo-applications.store";

export { seedCandidateExtensions };
