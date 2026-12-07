import { create } from "zustand";
import { persist } from "zustand/middleware";

import type { Role } from "@/features/auth/types/auth.types";
import { getDefaultDashboardLayout } from "@/features/dashboard/utils/dashboard-layout";
import type { DashboardLayoutPreferences } from "@/features/profile/types/profile.types";
import { clientPersistStorage } from "@/lib/storage/client-persist-storage";
import { STORAGE_KEYS } from "@/lib/storage/storage-keys";

export function getDashboardLayoutKey(userId: string, role: Role): string {
  return `${userId}:${role}`;
}

interface DashboardLayoutStore {
  layouts: Record<string, DashboardLayoutPreferences>;
  getLayout: (userId: string, role: Role) => DashboardLayoutPreferences;
  setLayout: (userId: string, role: Role, layout: DashboardLayoutPreferences) => void;
  resetLayout: (userId: string, role: Role) => void;
}

export const useDashboardLayoutStore = create<DashboardLayoutStore>()(
  persist(
    (set, get) => ({
      layouts: {},

      getLayout: (userId, role) => {
        return get().layouts[getDashboardLayoutKey(userId, role)] ?? getDefaultDashboardLayout(role);
      },

      setLayout: (userId, role, layout) => {
        set((state) => ({
          layouts: {
            ...state.layouts,
            [getDashboardLayoutKey(userId, role)]: layout,
          },
        }));
      },

      resetLayout: (userId, role) => {
        set((state) => ({
          layouts: {
            ...state.layouts,
            [getDashboardLayoutKey(userId, role)]: getDefaultDashboardLayout(role),
          },
        }));
      },
    }),
    {
      name: STORAGE_KEYS.DASHBOARD_LAYOUT,
      storage: clientPersistStorage,
      partialize: (state) => ({ layouts: state.layouts }),
    }
  )
);
