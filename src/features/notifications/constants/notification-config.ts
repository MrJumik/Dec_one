import {
  BriefcaseIcon,
  ClipboardListIcon,
  ClipboardCheckIcon,
  ShieldAlertIcon,
  ShieldCheckIcon,
  UserCheckIcon,
  UserPlusIcon,
  AlertTriangleIcon,
} from "lucide-react";

import type {
  NotificationCategory,
  NotificationFilter,
  NotificationType,
  NotificationTypeConfig,
} from "@/features/notifications/types/notification.types";

export const NOTIFICATION_TYPE_CONFIG: Record<NotificationType, NotificationTypeConfig> = {
  new_candidate: {
    label: "New Candidate",
    icon: UserPlusIcon,
    iconClassName: "bg-info/15 text-info",
  },
  task_assigned: {
    label: "Task Assigned",
    icon: ClipboardListIcon,
    iconClassName: "bg-warning/15 text-warning",
  },
  task_completed: {
    label: "Task Completed",
    icon: ClipboardCheckIcon,
    iconClassName: "bg-success/15 text-success",
  },
  security_check_requested: {
    label: "Security Check Requested",
    icon: ShieldAlertIcon,
    iconClassName: "bg-warning/15 text-warning",
  },
  security_check_completed: {
    label: "Security Check Completed",
    icon: ShieldCheckIcon,
    iconClassName: "bg-success/15 text-success",
  },
  onboarding_created: {
    label: "Onboarding Created",
    icon: UserCheckIcon,
    iconClassName: "bg-primary/15 text-primary",
  },
  position_created: {
    label: "Vacancy Created",
    icon: BriefcaseIcon,
    iconClassName: "bg-info/15 text-info",
  },
  position_closed: {
    label: "Vacancy Closed",
    icon: BriefcaseIcon,
    iconClassName: "bg-muted text-muted-foreground",
  },
  user_created: {
    label: "User Created",
    icon: UserPlusIcon,
    iconClassName: "bg-[#a855f7]/15 text-[#a855f7]",
  },
  recommendation_created: {
    label: "New Recommendation",
    icon: UserPlusIcon,
    iconClassName: "bg-info/15 text-info",
  },
  recommendation_duplicate_found: {
    label: "Duplicate Found",
    icon: AlertTriangleIcon,
    iconClassName: "bg-destructive/15 text-destructive",
  },
  recommendation_converted: {
    label: "Recommendation Converted",
    icon: UserCheckIcon,
    iconClassName: "bg-success/15 text-success",
  },
};

export const NOTIFICATION_FILTERS: { id: NotificationFilter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "unread", label: "Unread" },
  { id: "tasks", label: "Tasks" },
  { id: "candidates", label: "Candidates" },
  { id: "system", label: "System" },
];

export const CATEGORY_TYPES: Record<NotificationCategory, NotificationType[]> = {
  tasks: ["task_assigned", "task_completed"],
  candidates: [
    "new_candidate",
    "security_check_requested",
    "security_check_completed",
    "onboarding_created",
    "recommendation_created",
    "recommendation_duplicate_found",
    "recommendation_converted",
  ],
  system: ["position_created", "position_closed", "user_created"],
};
