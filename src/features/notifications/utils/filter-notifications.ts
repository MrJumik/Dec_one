import type {
  Notification,
  NotificationFilter,
} from "@/features/notifications/types/notification.types";

function filterNotifications(
  notifications: Notification[],
  filter: NotificationFilter
): Notification[] {
  switch (filter) {
    case "unread":
      return notifications.filter((notification) => !notification.read);
    case "tasks":
    case "candidates":
    case "system":
      return notifications.filter((notification) => notification.category === filter);
    default:
      return notifications;
  }
}

function countUnread(notifications: Notification[]): number {
  return notifications.filter((notification) => !notification.read).length;
}

export { countUnread, filterNotifications };
