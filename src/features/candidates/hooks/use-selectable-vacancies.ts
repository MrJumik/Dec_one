"use client";

import { useMemo } from "react";

import { useActiveBase } from "@/features/candidates/hooks/use-active-base";
import type { Position } from "@/features/positions/types/position.types";
import { useScopedPositions } from "@/features/positions/hooks/use-scoped-positions";
import { vacancyMatchesBaseFilter } from "@/features/positions/utils/vacancy-base";

/**
 * Vacancies a recruiter may select: restricted by the current data scope and
 * by the base chosen in the header switcher. `all` keeps every scoped vacancy.
 */
export function useSelectableVacancies(): Position[] {
  const { activeBase } = useActiveBase();
  const positions = useScopedPositions();

  return useMemo(
    () => positions.filter((position) => vacancyMatchesBaseFilter(position, activeBase)),
    [activeBase, positions]
  );
}
