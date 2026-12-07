export type ActivityFeedEventType =
  | "candidate_created"
  | "candidate_status_changed"
  | "candidate_hired"
  | "task_completed"
  | "vacancy_created"
  | "vacancy_closed"
  | "security_check_started"
  | "security_check_approved"
  | "onboarding_created"
  | "user_updated"
  | "pipeline_updated"
  | "candidate_document_uploaded"
  | "candidate_document_deleted"
  | "candidate_document_replaced"
  | "recommendation_created"
  | "recommendation_duplicate_detected"
  | "recommendation_converted";

export type ActivityFeedDateFilter = "all" | "today" | "week" | "month";

export interface ActivityFeedEvent {
  id: string;
  type: ActivityFeedEventType;
  userId: string;
  userName: string;
  userInitials: string;
  userAvatarColor: string;
  action: string;
  target: string;
  targetHref?: string;
  timestamp: number;
}

export interface ActivityFeedFiltersState {
  userId: string;
  eventType: ActivityFeedEventType | "all";
  date: ActivityFeedDateFilter;
}

export const DEFAULT_ACTIVITY_FEED_FILTERS: ActivityFeedFiltersState = {
  userId: "all",
  eventType: "all",
  date: "all",
};

export interface CreateActivityFeedEventInput {
  type: ActivityFeedEventType;
  userId: string;
  userName: string;
  userInitials: string;
  userAvatarColor: string;
  action: string;
  target: string;
  targetHref?: string;
}
