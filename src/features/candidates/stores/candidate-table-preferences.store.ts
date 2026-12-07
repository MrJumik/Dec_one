import { create } from "zustand";
import { persist } from "zustand/middleware";

import type {
  CandidateTableColumnId,
  CandidateTablePreferences,
} from "@/features/candidates/types/candidate-table-preferences.types";
import {
  getDefaultCandidateTablePreferences,
  isCandidateTableColumnId,
  normalizeCandidateTablePreferences,
} from "@/features/candidates/types/candidate-table-preferences.types";
import { clientPersistStorage } from "@/lib/storage/client-persist-storage";
import { STORAGE_KEYS } from "@/lib/storage/storage-keys";

interface CandidateTablePreferencesStore {
  columnsByUser: Record<string, CandidateTablePreferences>;
  getColumns: (userId: string) => CandidateTablePreferences;
  getVisibleColumns: (userId: string) => CandidateTableColumnId[];
  setColumns: (userId: string, value: unknown) => CandidateTablePreferences;
  setVisibility: (
    userId: string,
    columnId: CandidateTableColumnId,
    visible: boolean
  ) => CandidateTablePreferences | null;
  reorderColumns: (
    userId: string,
    order: readonly CandidateTableColumnId[]
  ) => CandidateTablePreferences;
  resetColumns: (userId: string) => CandidateTablePreferences;
}

function writeColumns(
  set: (partial: {
    columnsByUser: Record<string, CandidateTablePreferences>;
  }) => void,
  state: CandidateTablePreferencesStore,
  userId: string,
  columns: CandidateTablePreferences
): CandidateTablePreferences {
  set({
    columnsByUser: { ...state.columnsByUser, [userId]: columns },
  });
  return columns;
}

export const useCandidateTablePreferencesStore = create<CandidateTablePreferencesStore>()(
  persist(
    (set, get) => ({
      columnsByUser: {},

      getColumns: (userId) => normalizeCandidateTablePreferences(get().columnsByUser[userId]),

      getVisibleColumns: (userId) => {
        const columns = get().getColumns(userId);
        return columns.order.filter((columnId) => !columns.hidden.includes(columnId));
      },

      setColumns: (userId, value) => {
        const columns = normalizeCandidateTablePreferences(value);
        return writeColumns(set, get(), userId, columns);
      },

      setVisibility: (userId, columnId, visible) => {
        if (!isCandidateTableColumnId(columnId)) return null;

        const columns = get().getColumns(userId);
        const isHidden = columns.hidden.includes(columnId);
        if (isHidden === !visible) return null;

        const hidden = visible
          ? columns.hidden.filter((id) => id !== columnId)
          : [...columns.hidden, columnId];

        if (!visible && columns.order.length - hidden.length < 1) return null;

        return writeColumns(set, get(), userId, { ...columns, hidden });
      },

      reorderColumns: (userId, order) => {
        const columns = get().getColumns(userId);
        const normalized = normalizeCandidateTablePreferences({ ...columns, order });

        if (normalized.order.every((columnId, index) => columns.order[index] === columnId)) {
          return columns;
        }

        return writeColumns(set, get(), userId, { ...columns, order: normalized.order });
      },

      resetColumns: (userId) =>
        writeColumns(set, get(), userId, getDefaultCandidateTablePreferences()),
    }),
    {
      name: STORAGE_KEYS.CANDIDATE_TABLE_COLUMNS,
      storage: clientPersistStorage,
      partialize: (state) => ({ columnsByUser: state.columnsByUser }),
    }
  )
);
