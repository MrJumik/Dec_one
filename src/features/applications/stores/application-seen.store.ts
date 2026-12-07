import { create } from "zustand";
import { persist } from "zustand/middleware";

import { clientPersistStorage } from "@/lib/storage/client-persist-storage";
import { STORAGE_KEYS } from "@/lib/storage/storage-keys";

interface ApplicationSeenStore {
  seenIds: Record<string, true>;
  markSeen: (applicationId: string) => void;
  isSeen: (applicationId: string) => boolean;
  clearSeen: () => void;
}

export const useApplicationSeenStore = create<ApplicationSeenStore>()(
  persist(
    (set, get) => ({
      seenIds: {},

      markSeen: (applicationId) => {
        if (get().seenIds[applicationId]) {
          return;
        }

        set((state) => ({
          seenIds: { ...state.seenIds, [applicationId]: true },
        }));
      },

      isSeen: (applicationId) => Boolean(get().seenIds[applicationId]),

      clearSeen: () => set({ seenIds: {} }),
    }),
    {
      name: STORAGE_KEYS.APPLICATION_SEEN,
      storage: clientPersistStorage,
      partialize: (state) => ({ seenIds: state.seenIds }),
    }
  )
);
