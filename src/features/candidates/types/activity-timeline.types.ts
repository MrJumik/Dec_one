import type { LucideIcon } from "lucide-react";

export type ActivityTimelineFilter =
  | "all"
  | "recruitment"
  | "security"
  | "documents"
  | "automation";

export type ActivityTimelineEventType =
  | "candidate_created"
  | "recruiter_assigned"
  | "interview_scheduled"
  | "interview_completed"
  | "security_check_requested"
  | "security_check_approved"
  | "onboarding_created"
  | "documents_uploaded"
  | "document_uploaded"
  | "document_deleted"
  | "document_replaced"
  | "offer_sent"
  | "candidate_hired"
  | "pipeline_moved"
  | "status_updated"
  | "referral_updated"
  | "task_created"
  | "task_completed";

export type ActivityTimelineTone = "success" | "warning" | "info" | "neutral";

export interface ActivityTimelineEvent {
  id: string;
  type: ActivityTimelineEventType;
  title: string;
  description: string;
  date: string;
  time: string;
  user: string;
  tone: ActivityTimelineTone;
}

export interface ActivityTimelineIconConfig {
  icon: LucideIcon;
  className: string;
  ringClassName: string;
}
