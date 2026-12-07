"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

import {
  DEFAULT_STATISTICS_FILTERS,
  type StatisticsFiltersState,
} from "@/features/statistics/types/statistics.types";
import { clientPersistStorage } from "@/lib/storage/client-persist-storage";
import { STORAGE_KEYS } from "@/lib/storage/storage-keys";

interface StatisticsFiltersStore {
  filters: StatisticsFiltersState;
  setFilters: (patch: Partial<StatisticsFiltersState>) => void;
  resetFilters: () => void;
}

export const useStatisticsFiltersStore = create<StatisticsFiltersStore>()(
  persist(
    (set) => ({
      filters: DEFAULT_STATISTICS_FILTERS,

      setFilters: (patch) => {
        set((state) => ({
          filters: { ...state.filters, ...patch },
        }));
      },

      resetFilters: () => {
        set({ filters: DEFAULT_STATISTICS_FILTERS });
      },
    }),
    {
      name: STORAGE_KEYS.STATISTICS_FILTERS,
      storage: clientPersistStorage,
      partialize: (state) => ({ filters: state.filters }),
    }
  )
);
