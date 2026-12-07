"use client";

import { usePositionsStore } from "@/features/positions/stores/positions.store";
import { positionToScopeSubject } from "@/features/positions/utils/position-scope";
import { useScopedList } from "@/lib/access-control/hooks";

export function useScopedPositions() {
  const positions = usePositionsStore((state) => state.positions);

  return useScopedList(positions, "positions", positionToScopeSubject);
}
