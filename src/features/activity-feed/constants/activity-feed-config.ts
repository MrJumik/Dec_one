import type { LucideIcon } from "lucide-react";
import {
  BriefcaseIcon,
  FileUpIcon,
  GitBranchIcon,
  RefreshCwIcon,
  ClipboardCheckIcon,
  ReplaceIcon,
  Trash2Icon,
  UserPlusIcon,
  UserPenIcon,
  ShieldCheckIcon,
  ShieldAlertIcon,
  AlertTriangleIcon,
  UserCheckIcon,
} from "lucide-react";

import type { ActivityFeedEventType } from "@/features/activity-feed/types/activity-feed.types";

export const ACTIVITY_FEED_EVENT_CONFIG: Record<
  ActivityFeedEventType,
  { icon: LucideIcon; iconClassName: string }
> = {
  candidate_created: {
    icon: UserPlusIcon,
    iconClassName: "bg-info/15 text-info",
  },
  candidate_status_changed: {
    icon: RefreshCwIcon,
    iconClassName: "bg-primary/15 text-primary",
  },
  candidate_hired: {
    icon: UserCheckIcon,
    iconClassName: "bg-success/15 text-success",
  },
  task_completed: {
    icon: ClipboardCheckIcon,
    iconClassName: "bg-success/15 text-success",
  },
  vacancy_created: {
    icon: BriefcaseIcon,
    iconClassName: "bg-warning/15 text-warning",
  },
  vacancy_closed: {
    icon: BriefcaseIcon,
    iconClassName: "bg-muted text-muted-foreground",
  },
  security_check_started: {
    icon: ShieldAlertIcon,
    iconClassName: "bg-warning/15 text-warning",
  },
  security_check_approved: {
    icon: ShieldCheckIcon,
    iconClassName: "bg-success/15 text-success",
  },
  onboarding_created: {
    icon: UserCheckIcon,
    iconClassName: "bg-primary/15 text-primary",
  },
  user_updated: {
    icon: UserPenIcon,
    iconClassName: "bg-[#a855f7]/15 text-[#a855f7]",
  },
  pipeline_updated: {
    icon: GitBranchIcon,
    iconClassName: "bg-info/15 text-info",
  },
  candidate_document_uploaded: {
    icon: FileUpIcon,
    iconClassName: "bg-success/15 text-success",
  },
  candidate_document_deleted: {
    icon: Trash2Icon,
    iconClassName: "bg-destructive/15 text-destructive",
  },
  candidate_document_replaced: {
    icon: ReplaceIcon,
    iconClassName: "bg-info/15 text-info",
  },
  recommendation_created: {
    icon: UserPlusIcon,
    iconClassName: "bg-info/15 text-info",
  },
  recommendation_duplicate_detected: {
    icon: AlertTriangleIcon,
    iconClassName: "bg-destructive/15 text-destructive",
  },
  recommendation_converted: {
    icon: UserCheckIcon,
    iconClassName: "bg-success/15 text-success",
  },
};
