import { create } from "zustand";
import { persist } from "zustand/middleware";

import type { Application, ApplicationOwner } from "@/features/applications/types/application.types";
import type { Candidate } from "@/features/candidates/types/candidate.types";
import { DEMO_APPLICATIONS } from "@/lib/demo/seeds/demo-applications.seed";
import { DEMO_CANDIDATES } from "@/lib/demo/seeds/demo-candidates.seed";
import { clientPersistStorage } from "@/lib/storage/client-persist-storage";
import { STORAGE_KEYS } from "@/lib/storage/storage-keys";

interface PresentationDataStore {
  candidates: Candidate[];
  applications: Application[];
  setCandidates: (candidates: Candidate[]) => void;
  setApplications: (applications: Application[]) => void;
  getCandidateById: (id: string) => Candidate | null;
  addCandidate: (candidate: Candidate) => Candidate;
  updateCandidate: (id: string, updates: Partial<Candidate>) => Candidate | null;
  removeCandidate: (id: string) => boolean;
  getApplicationById: (id: string) => Application | null;
  updateApplication: (id: string, updates: Partial<Application>) => Application | null;
  takeApplicationIntoWork: (
    applicationId: string,
    owner: ApplicationOwner,
    candidateId: string
  ) => Application | null;
  resetToSeedData: () => void;
}

export const usePresentationDataStore = create<PresentationDataStore>()(
  persist(
    (set, get) => ({
      candidates: DEMO_CANDIDATES,
      applications: DEMO_APPLICATIONS,

      setCandidates: (candidates) => set({ candidates }),

      setApplications: (applications) => set({ applications }),

      getCandidateById: (id) => get().candidates.find((candidate) => candidate.id === id) ?? null,

      addCandidate: (candidate) => {
        set((state) => ({ candidates: [candidate, ...state.candidates] }));
        return candidate;
      },

      updateCandidate: (id, updates) => {
        let updated: Candidate | null = null;

        set((state) => ({
          candidates: state.candidates.map((candidate) => {
            if (candidate.id !== id) {
              return candidate;
            }

            updated = { ...candidate, ...updates };
            return updated;
          }),
        }));

        return updated;
      },

      removeCandidate: (id) => {
        const before = get().candidates.length;
        set((state) => ({
          candidates: state.candidates.filter((candidate) => candidate.id !== id),
        }));
        return get().candidates.length < before;
      },

      getApplicationById: (id) =>
        get().applications.find((application) => application.id === id) ?? null,

      updateApplication: (id, updates) => {
        let updated: Application | null = null;

        set((state) => ({
          applications: state.applications.map((application) => {
            if (application.id !== id) {
              return application;
            }

            updated = { ...application, ...updates };
            return updated;
          }),
        }));

        return updated;
      },

      takeApplicationIntoWork: (applicationId, owner, candidateId) => {
        const existing = get().getApplicationById(applicationId);
        if (!existing) {
          return null;
        }

        return get().updateApplication(applicationId, {
          owner,
          status: "assigned",
          isNew: false,
          assignedAt: new Date().toISOString(),
          candidateId,
          activity: [
            ...existing.activity,
            {
              id: `${applicationId}-take-work-${Date.now()}`,
              type: "assigned",
              messageKey: "assignedToRecruiter",
              messageParams: { name: owner.name },
              timestamp: new Date().toISOString(),
              actorName: owner.name,
            },
          ],
        });
      },

      resetToSeedData: () =>
        set({
          candidates: DEMO_CANDIDATES,
          applications: DEMO_APPLICATIONS,
        }),
    }),
    {
      name: STORAGE_KEYS.PRESENTATION_DATA,
      storage: clientPersistStorage,
      skipHydration: true,
      partialize: (state) => ({
        candidates: state.candidates,
        applications: state.applications,
      }),
    }
  )
);
