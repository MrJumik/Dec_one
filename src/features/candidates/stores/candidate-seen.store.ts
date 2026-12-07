import { create } from "zustand";
import { persist } from "zustand/middleware";

import { clientPersistStorage } from "@/lib/storage/client-persist-storage";
import { STORAGE_KEYS } from "@/lib/storage/storage-keys";

interface CandidateSeenStore {
  seenIds: Record<string, true>;
  markSeen: (candidateId: string) => void;
  isSeen: (candidateId: string) => boolean;
}

export const useCandidateSeenStore = create<CandidateSeenStore>()(
  persist(
    (set, get) => ({
      seenIds: {},

      markSeen: (candidateId) => {
        if (get().seenIds[candidateId]) {
          return;
        }

        set((state) => ({
          seenIds: { ...state.seenIds, [candidateId]: true },
        }));
      },

      isSeen: (candidateId) => Boolean(get().seenIds[candidateId]),
    }),
    {
      name: STORAGE_KEYS.CANDIDATE_SEEN,
      storage: clientPersistStorage,
      partialize: (state) => ({ seenIds: state.seenIds }),
    }
  )
);
