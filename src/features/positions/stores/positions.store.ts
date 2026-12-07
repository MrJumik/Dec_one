import { create } from "zustand";
import { persist } from "zustand/middleware";

import type { Position } from "@/features/positions/types/position.types";
import {
  INITIAL_MOCK_POSITIONS,
  withVacancyBaseDefaults,
} from "@/features/positions/utils/position-helpers";
import { STORAGE_KEYS } from "@/lib/storage/storage-keys";
import { clientPersistStorage } from "@/lib/storage/client-persist-storage";

interface PositionsStore {
  positions: Position[];
  getPosition: (id: string) => Position | undefined;
  addPosition: (position: Position) => void;
  updatePosition: (id: string, updates: Partial<Position>) => Position | undefined;
}

export const usePositionsStore = create<PositionsStore>()(
  persist(
    (set, get) => ({
      positions: INITIAL_MOCK_POSITIONS,

      getPosition: (id) => get().positions.find((p) => p.id === id),

      addPosition: (position) =>
        set((state) => ({ positions: [position, ...state.positions] })),

      updatePosition: (id, updates) => {
        let updatedPosition: Position | undefined;

        set((state) => ({
          positions: state.positions.map((p) => {
            if (p.id !== id) return p;
            updatedPosition = { ...p, ...updates };
            return updatedPosition;
          }),
        }));

        return updatedPosition;
      },
    }),
    {
      name: STORAGE_KEYS.POSITIONS,
      storage: clientPersistStorage,
      skipHydration: true,
      partialize: (state) => ({ positions: state.positions }),
      merge: (persisted, current) => {
        const stored = (persisted as { positions?: Position[] } | undefined)?.positions;
        return {
          ...current,
          positions: stored ? stored.map(withVacancyBaseDefaults) : current.positions,
        };
      },
    }
  )
);
