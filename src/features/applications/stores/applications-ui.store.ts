import { create } from "zustand";

import {
  DEFAULT_APPLICATION_FILTERS,
  type ApplicationFiltersState,
} from "@/features/applications/types/application-filters.types";

interface ApplicationsUiStore {
  filters: ApplicationFiltersState;
  setFilters: (filters: ApplicationFiltersState) => void;
  resetFilters: () => void;
}

export const useApplicationsUiStore = create<ApplicationsUiStore>()((set) => ({
  filters: DEFAULT_APPLICATION_FILTERS,
  setFilters: (filters) => set({ filters }),
  resetFilters: () => set({ filters: DEFAULT_APPLICATION_FILTERS }),
}));
