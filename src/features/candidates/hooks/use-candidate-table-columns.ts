"use client";

import { useCallback, useEffect, useMemo, useRef } from "react";
import { arrayMove } from "@dnd-kit/sortable";

import { useAuth } from "@/features/auth/context/authentication-context";
import { useSession } from "@/features/auth/context/session-context";
import { localPreferencesApi } from "@/features/candidates/services/local-preferences-api.service";
import { useCandidateTablePreferencesStore } from "@/features/candidates/stores/candidate-table-preferences.store";
import type {
  CandidateTableColumnId,
  CandidateTablePreferences,
} from "@/features/candidates/types/candidate-table-preferences.types";
import {
  isCandidateTableColumnId,
  isCandidateTablePreferences,
  isDefaultCandidateTablePreferences,
  normalizeCandidateTablePreferences,
} from "@/features/candidates/types/candidate-table-preferences.types";
import { isLocalSqliteDriver } from "@/lib/local-db/driver";

export const CANDIDATE_TABLE_COLUMNS_PREFERENCE_KEY = "candidate-table-columns";

interface UseCandidateTableColumnsResult {
  columns: CandidateTableColumnId[];
  visibleColumns: CandidateTableColumnId[];
  isVisible: (columnId: CandidateTableColumnId) => boolean;
  toggleColumn: (columnId: CandidateTableColumnId) => boolean;
  reorderColumns: (columnId: CandidateTableColumnId, overColumnId: CandidateTableColumnId) => void;
  resetColumns: () => void;
  isDefault: boolean;
}

function useCandidateTableColumns(): UseCandidateTableColumnsResult {
  const { user } = useAuth();
  const { session } = useSession();
  const userId = session?.user.id ?? user?.id ?? null;

  const columnsByUser = useCandidateTablePreferencesStore((state) => state.columnsByUser);
  const setStoredColumns = useCandidateTablePreferencesStore((state) => state.setColumns);
  const setStoredVisibility = useCandidateTablePreferencesStore((state) => state.setVisibility);
  const reorderStoredColumns = useCandidateTablePreferencesStore((state) => state.reorderColumns);
  const resetStoredColumns = useCandidateTablePreferencesStore((state) => state.resetColumns);

  const loadedFor = useRef<string | null>(null);
  const editedFor = useRef<string | null>(null);

  const columns = useMemo(
    () => normalizeCandidateTablePreferences(userId ? columnsByUser[userId] : undefined),
    [columnsByUser, userId]
  );
  const visibleColumns = useMemo(
    () => columns.order.filter((columnId) => !columns.hidden.includes(columnId)),
    [columns]
  );

  const mirrorToServer = useCallback(
    (next: CandidateTablePreferences | null) => {
      if (!userId || !next) return;

      editedFor.current = userId;
      if (!isLocalSqliteDriver()) return;

      void localPreferencesApi
        .save(CANDIDATE_TABLE_COLUMNS_PREFERENCE_KEY, next)
        .catch((error: unknown) => {
          console.error("[Preferences] Failed to save candidate table columns:", error);
        });
    },
    [userId]
  );

  useEffect(() => {
    if (!userId || !isLocalSqliteDriver() || loadedFor.current === userId) return;
    loadedFor.current = userId;

    void localPreferencesApi
      .get<unknown>(CANDIDATE_TABLE_COLUMNS_PREFERENCE_KEY)
      .then((stored) => {
        if (editedFor.current === userId || !isCandidateTablePreferences(stored)) return;
        setStoredColumns(userId, stored);
      })
      .catch(() => undefined);
  }, [setStoredColumns, userId]);

  const isVisible = useCallback(
    (columnId: CandidateTableColumnId) => !columns.hidden.includes(columnId),
    [columns.hidden]
  );

  const toggleColumn = useCallback(
    (columnId: CandidateTableColumnId): boolean => {
      if (!userId || !isCandidateTableColumnId(columnId)) return false;

      const next = setStoredVisibility(userId, columnId, !isVisible(columnId));
      mirrorToServer(next);
      return next !== null;
    },
    [isVisible, mirrorToServer, setStoredVisibility, userId]
  );

  const reorderColumns = useCallback(
    (columnId: CandidateTableColumnId, overColumnId: CandidateTableColumnId): void => {
      if (!userId || !isCandidateTableColumnId(columnId) || !isCandidateTableColumnId(overColumnId)) {
        return;
      }

      const from = columns.order.indexOf(columnId);
      const to = columns.order.indexOf(overColumnId);
      if (from < 0 || to < 0 || from === to) return;

      const nextOrder = arrayMove(columns.order, from, to);
      mirrorToServer(reorderStoredColumns(userId, nextOrder));
    },
    [columns.order, mirrorToServer, reorderStoredColumns, userId]
  );

  const resetColumns = useCallback((): void => {
    if (!userId) return;
    mirrorToServer(resetStoredColumns(userId));
  }, [mirrorToServer, resetStoredColumns, userId]);

  return {
    columns: columns.order,
    visibleColumns,
    isVisible,
    toggleColumn,
    reorderColumns,
    resetColumns,
    isDefault: isDefaultCandidateTablePreferences(columns),
  };
}

export { useCandidateTableColumns };
