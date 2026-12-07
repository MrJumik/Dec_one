import { create } from "zustand";
import { persist } from "zustand/middleware";

import { SITE_CONFIG } from "@/config/site";
import { STORAGE_KEYS } from "@/lib/storage/storage-keys";
import { clientPersistStorage } from "@/lib/storage/client-persist-storage";

interface WorkspaceSettings {
  workspaceName: string;
  supportEmail: string;
}

interface SettingsStore {
  settings: WorkspaceSettings;
  updateSettings: (input: Partial<WorkspaceSettings>) => void;
  resetSettings: () => void;
}

const DEFAULT_SETTINGS: WorkspaceSettings = {
  workspaceName: SITE_CONFIG.workspaceName,
  supportEmail: "support@december-one.io",
};

export const useSettingsStore = create<SettingsStore>()(
  persist(
    (set) => ({
      settings: DEFAULT_SETTINGS,

      updateSettings: (input) => {
        set((state) => ({
          settings: { ...state.settings, ...input },
        }));
      },

      resetSettings: () => {
        set({ settings: DEFAULT_SETTINGS });
      },
    }),
    {
      name: STORAGE_KEYS.SETTINGS,
      storage: clientPersistStorage,
      skipHydration: true,
      partialize: (state) => ({ settings: state.settings }),
    }
  )
);
