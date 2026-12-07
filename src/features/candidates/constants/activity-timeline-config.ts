import type { LucideIcon } from "lucide-react";
import {
  CalendarIcon,
  CheckCircle2Icon,
  ClipboardListIcon,
  FileUpIcon,
  GitBranchIcon,
  PhoneIcon,
  RefreshCwIcon,
  ReplaceIcon,
  SendIcon,
  ShieldCheckIcon,
  Trash2Icon,
  UserPlusIcon,
  UsersIcon,
} from "lucide-react";

import type {
  ActivityTimelineEventType,
  ActivityTimelineIconConfig,
  ActivityTimelineTone,
  ActivityTimelineFilter,
} from "@/features/candidates/types/activity-timeline.types";

export const ACTIVITY_TIMELINE_TONE_STYLES: Record<
  ActivityTimelineTone,
  { icon: ActivityTimelineIconConfig; line: string }
> = {
  success: {
    icon: {
      icon: CheckCircle2Icon,
      className: "bg-success/15 text-success",
      ringClassName: "ring-success/25",
    },
    line: "bg-success/30",
  },
  warning: {
    icon: {
      icon: ShieldCheckIcon,
      className: "bg-warning/15 text-warning",
      ringClassName: "ring-warning/25",
    },
    line: "bg-warning/30",
  },
  info: {
    icon: {
      icon: CalendarIcon,
      className: "bg-info/15 text-info",
      ringClassName: "ring-info/25",
    },
    line: "bg-info/30",
  },
  neutral: {
    icon: {
      icon: UserPlusIcon,
      className: "bg-muted text-muted-foreground",
      ringClassName: "ring-border",
    },
    line: "bg-border",
  },
};

export const ACTIVITY_TIMELINE_EVENT_CONFIG: Record<
  ActivityTimelineEventType,
  { tone: ActivityTimelineTone; icon: LucideIcon }
> = {
  candidate_created: { tone: "neutral", icon: UserPlusIcon },
  recruiter_assigned: { tone: "info", icon: UserPlusIcon },
  interview_scheduled: { tone: "info", icon: CalendarIcon },
  interview_completed: { tone: "success", icon: CheckCircle2Icon },
  security_check_requested: { tone: "warning", icon: ShieldCheckIcon },
  security_check_approved: { tone: "success", icon: ShieldCheckIcon },
  onboarding_created: { tone: "info", icon: ClipboardListIcon },
  documents_uploaded: { tone: "neutral", icon: FileUpIcon },
  document_uploaded: { tone: "success", icon: FileUpIcon },
  document_deleted: { tone: "warning", icon: Trash2Icon },
  document_replaced: { tone: "info", icon: ReplaceIcon },
  offer_sent: { tone: "info", icon: SendIcon },
  candidate_hired: { tone: "success", icon: CheckCircle2Icon },
  pipeline_moved: { tone: "info", icon: GitBranchIcon },
  status_updated: { tone: "neutral", icon: RefreshCwIcon },
  referral_updated: { tone: "info", icon: UsersIcon },
  task_created: { tone: "warning", icon: ClipboardListIcon },
  task_completed: { tone: "success", icon: CheckCircle2Icon },
};

export const ACTIVITY_TIMELINE_EVENT_ICONS: Partial<
  Record<ActivityTimelineEventType, LucideIcon>
> = {
  interview_scheduled: CalendarIcon,
  interview_completed: PhoneIcon,
  documents_uploaded: FileUpIcon,
  document_uploaded: FileUpIcon,
  document_deleted: Trash2Icon,
  document_replaced: ReplaceIcon,
};

export const ACTIVITY_TIMELINE_FILTERS: {
  id: ActivityTimelineFilter;
  label: string;
}[] = [
  { id: "all", label: "All" },
  { id: "recruitment", label: "Recruitment" },
  { id: "security", label: "Security" },
  { id: "documents", label: "Documents" },
  { id: "automation", label: "Automation" },
];

export const ACTIVITY_TIMELINE_EVENT_FILTER: Record<
  ActivityTimelineEventType,
  Exclude<ActivityTimelineFilter, "all">
> = {
  candidate_created: "recruitment",
  recruiter_assigned: "recruitment",
  interview_scheduled: "recruitment",
  interview_completed: "recruitment",
  offer_sent: "recruitment",
  candidate_hired: "recruitment",
  pipeline_moved: "recruitment",
  status_updated: "recruitment",
  referral_updated: "recruitment",
  task_created: "automation",
  task_completed: "automation",
  security_check_requested: "security",
  security_check_approved: "security",
  documents_uploaded: "documents",
  document_uploaded: "documents",
  document_deleted: "documents",
  document_replaced: "documents",
  onboarding_created: "automation",
};

export const ACTIVITY_TIMELINE_VISIBLE_COUNT = 5;
