import { create } from "zustand";
import { persist } from "zustand/middleware";

import { MOCK_NOTIFICATIONS } from "@/features/notifications/constants/mock-notifications";
import type {
  CreateNotificationInput,
  Notification,
} from "@/features/notifications/types/notification.types";
import { countUnread } from "@/features/notifications/utils/filter-notifications";
import { formatNotificationTime } from "@/features/notifications/utils/format-notification-time";
import { STORAGE_KEYS } from "@/lib/storage/storage-keys";
import { clientPersistStorage } from "@/lib/storage/client-persist-storage";

interface NotificationsStore {
  notifications: Notification[];
  markAsRead: (id: string) => void;
  markAllAsRead: () => void;
  clearAll: () => void;
  addNotification: (input: CreateNotificationInput) => void;
  getUnreadCount: () => number;
}

export const useNotificationsStore = create<NotificationsStore>()(
  persist(
    (set, get) => ({
      notifications: MOCK_NOTIFICATIONS,

      markAsRead: (id) =>
        set((state) => ({
          notifications: state.notifications.map((notification) =>
            notification.id === id ? { ...notification, read: true } : notification
          ),
        })),

      markAllAsRead: () =>
        set((state) => ({
          notifications: state.notifications.map((notification) => ({
            ...notification,
            read: true,
          })),
        })),

      clearAll: () => set({ notifications: [] }),

      addNotification: (input) =>
        set((state) => {
          const timestamp = Date.now();
          const notification: Notification = {
            id: `n-${timestamp}`,
            type: input.type,
            category: input.category,
            title: input.title,
            description: input.description,
            timestamp,
            time: formatNotificationTime(timestamp),
            read: false,
            actionHref: input.actionHref,
            actionLabel: input.actionLabel,
          };

          return { notifications: [notification, ...state.notifications] };
        }),

      getUnreadCount: () => countUnread(get().notifications),
    }),
    {
      name: STORAGE_KEYS.NOTIFICATIONS,
      storage: clientPersistStorage,
      skipHydration: true,
    }
  )
);
