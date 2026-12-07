"use client";

import { useCallback, useEffect, useMemo, useRef } from "react";

import { useSession } from "@/features/auth/context/session-context";
import {
  getCandidateBaseFilterId,
  isCandidateBaseFilterId,
  type CandidateBaseFilterId,
} from "@/features/candidates/constants/candidate-bases";
import { useAccessibleBases } from "@/features/candidates/hooks/use-candidate-bases";
import { localPreferencesApi } from "@/features/candidates/services/local-preferences-api.service";
import { useActiveBaseStore } from "@/features/candidates/stores/active-base.store";
import { isLocalSqliteDriver } from "@/lib/local-db/driver";

export const ACTIVE_BASE_PREFERENCE_KEY = "active-base";

export function useActiveBase() {
  const { session } = useSession();
  const userId = session?.user.id ?? null;
  const accessibleBases = useAccessibleBases();
  const activeBaseByUser = useActiveBaseStore((state) => state.activeBaseByUser);
  const setStoredActiveBase = useActiveBaseStore((state) => state.setActiveBase);
  const loadedFor = useRef<string | null>(null);

  const accessibleIds = useMemo(
    () => accessibleBases.map((base) => base.id),
    [accessibleBases]
  );
  const storedBase = userId ? activeBaseByUser[userId] : undefined;
  const storedBaseId = getCandidateBaseFilterId(storedBase);
  const isStoredBaseValid =
    storedBase === "all" ||
    (storedBaseId !== null && accessibleIds.includes(storedBaseId));
  const activeBase: CandidateBaseFilterId | null = isStoredBaseValid
    ? storedBase === "all"
      ? "all"
      : storedBaseId
    : (accessibleIds[0] ?? null);
  const activeBaseId = getCandidateBaseFilterId(activeBase);

  useEffect(() => {
    if (!userId || !isLocalSqliteDriver() || loadedFor.current === userId) return;
    loadedFor.current = userId;

    void localPreferencesApi
      .get<string>(ACTIVE_BASE_PREFERENCE_KEY)
      .then((value) => {
        const normalized = getCandidateBaseFilterId(value);
        if (
          isCandidateBaseFilterId(value) &&
          (value === "all" || (normalized !== null && accessibleIds.includes(normalized)))
        ) {
          setStoredActiveBase(userId, value === "all" ? "all" : (normalized as string));
        }
      })
      .catch(() => undefined);
  }, [accessibleIds, setStoredActiveBase, userId]);

  const setActiveBase = useCallback(
    (baseId: CandidateBaseFilterId | string) => {
      if (!isCandidateBaseFilterId(baseId)) return;
      const normalized = getCandidateBaseFilterId(baseId);
      if (baseId !== "all" && (normalized === null || !accessibleIds.includes(normalized))) return;
      const canonicalBase = baseId === "all" ? "all" : (normalized as string);
      if (userId) setStoredActiveBase(userId, canonicalBase);
      if (userId && isLocalSqliteDriver()) {
        void localPreferencesApi
          .save(ACTIVE_BASE_PREFERENCE_KEY, canonicalBase)
          .catch((error) => console.error("[Preferences] Failed to save active base:", error));
      }
    },
    [accessibleIds, setStoredActiveBase, userId]
  );

  return { activeBase, activeBaseId, accessibleBases, setActiveBase };
}
