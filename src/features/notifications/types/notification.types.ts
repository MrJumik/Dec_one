import type { LucideIcon } from "lucide-react";

export type NotificationType =
  | "new_candidate"
  | "task_assigned"
  | "task_completed"
  | "security_check_requested"
  | "security_check_completed"
  | "onboarding_created"
  | "position_created"
  | "position_closed"
  | "user_created"
  | "recommendation_created"
  | "recommendation_duplicate_found"
  | "recommendation_converted";

export type NotificationCategory = "tasks" | "candidates" | "system";

export type NotificationFilter = "all" | "unread" | NotificationCategory;

export interface Notification {
  id: string;
  type: NotificationType;
  category: NotificationCategory;
  title: string;
  description: string;
  time: string;
  timestamp: number;
  read: boolean;
  actionHref?: string;
  actionLabel?: string;
}

export interface NotificationTypeConfig {
  label: string;
  icon: LucideIcon;
  iconClassName: string;
}

export interface CreateNotificationInput {
  type: NotificationType;
  category: NotificationCategory;
  title: string;
  description: string;
  actionHref?: string;
  actionLabel?: string;
}
