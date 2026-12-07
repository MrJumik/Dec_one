import { create } from "zustand";

import type { CandidateFiltersState } from "@/features/candidates/types/candidate.types";
import { DEFAULT_CANDIDATE_FILTERS } from "@/features/candidates/types/candidate.types";

export type CandidateSortField =
  | "createdAt"
  | "fullName"
  | "stage"
  | "position"
  | "recruiter";

export type CandidateSortDirection = "asc" | "desc";

export interface CandidateSortState {
  field: CandidateSortField;
  direction: CandidateSortDirection;
}

export const DEFAULT_CANDIDATE_SORT: CandidateSortState = {
  field: "createdAt",
  direction: "desc",
};

interface CandidatesUiStore {
  selectedCandidateId: string | null;
  filters: CandidateFiltersState;
  sort: CandidateSortState;
  setSelectedCandidateId: (id: string | null) => void;
  setFilters: (filters: CandidateFiltersState) => void;
  resetFilters: () => void;
  setSort: (sort: CandidateSortState) => void;
}

export const useCandidatesUiStore = create<CandidatesUiStore>()((set) => ({
  selectedCandidateId: null,
  filters: DEFAULT_CANDIDATE_FILTERS,
  sort: DEFAULT_CANDIDATE_SORT,

  setSelectedCandidateId: (id) => set({ selectedCandidateId: id }),

  setFilters: (filters) => set({ filters }),

  resetFilters: () => set({ filters: DEFAULT_CANDIDATE_FILTERS }),

  setSort: (sort) => set({ sort }),
}));
