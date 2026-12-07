import type { Application, ApplicationOwner } from "@/features/applications/types/application.types";
import { usePresentationDataStore } from "@/lib/demo/stores/presentation-data.store";

export function getDemoApplications(): Application[] {
  return usePresentationDataStore.getState().applications;
}

export function getDemoApplicationById(id: string): Application | null {
  return usePresentationDataStore.getState().getApplicationById(id);
}

export function updateDemoApplication(
  id: string,
  updates: Partial<Application>
): Application | null {
  return usePresentationDataStore.getState().updateApplication(id, updates);
}

export function takeDemoApplicationIntoWork(
  applicationId: string,
  owner: ApplicationOwner,
  candidateId: string
): Application | null {
  return usePresentationDataStore
    .getState()
    .takeApplicationIntoWork(applicationId, owner, candidateId);
}

/** Clears applications only — never resets candidates or other demo data. */
export function clearDemoApplications(): void {
  usePresentationDataStore.getState().setApplications([]);
}

export function resetDemoApplications(): void {
  usePresentationDataStore.getState().resetToSeedData();
}
