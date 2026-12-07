import { create } from "zustand";
import { persist } from "zustand/middleware";

import { clientPersistStorage } from "@/lib/storage/client-persist-storage";
import { STORAGE_KEYS } from "@/lib/storage/storage-keys";

interface ActiveBaseStore {
  activeBaseByUser: Record<string, string>;
  setActiveBase: (userId: string, baseId: string) => void;
}

export const useActiveBaseStore = create<ActiveBaseStore>()(
  persist(
    (set) => ({
      activeBaseByUser: {},
      setActiveBase: (userId, baseId) =>
        set((state) => ({
          activeBaseByUser: { ...state.activeBaseByUser, [userId]: baseId },
        })),
    }),
    {
      name: STORAGE_KEYS.ACTIVE_BASE,
      storage: clientPersistStorage,
      partialize: (state) => ({ activeBaseByUser: state.activeBaseByUser }),
    }
  )
);
