import { create } from "zustand";
import { persist } from "zustand/middleware";

import { MOCK_ACTIVITY_FEED } from "@/features/activity-feed/constants/mock-activity-feed";
import type {
  ActivityFeedEvent,
  CreateActivityFeedEventInput,
} from "@/features/activity-feed/types/activity-feed.types";
import { STORAGE_KEYS } from "@/lib/storage/storage-keys";
import { clientPersistStorage } from "@/lib/storage/client-persist-storage";

interface ActivityFeedStore {
  events: ActivityFeedEvent[];
  addEvent: (input: CreateActivityFeedEventInput) => void;
  clearEvents: () => void;
}

export const useActivityFeedStore = create<ActivityFeedStore>()(
  persist(
    (set) => ({
      events: MOCK_ACTIVITY_FEED,

      addEvent: (input) =>
        set((state) => ({
          events: [
            {
              id: `af-${Date.now()}`,
              type: input.type,
              userId: input.userId,
              userName: input.userName,
              userInitials: input.userInitials,
              userAvatarColor: input.userAvatarColor,
              action: input.action,
              target: input.target,
              targetHref: input.targetHref,
              timestamp: Date.now(),
            },
            ...state.events,
          ],
        })),

      clearEvents: () => set({ events: [] }),
    }),
    {
      name: STORAGE_KEYS.ACTIVITY_FEED,
      storage: clientPersistStorage,
      skipHydration: true,
    }
  )
);
