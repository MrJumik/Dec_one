"use client";

import { useTranslations } from "next-intl";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type {
  ActivityFeedEventType,
  ActivityFeedFiltersState,
} from "@/features/activity-feed/types/activity-feed.types";

interface ActivityFeedFiltersProps {
  filters: ActivityFeedFiltersState;
  users: { id: string; name: string }[];
  onChange: (filters: ActivityFeedFiltersState) => void;
}

const EVENT_TYPES: (ActivityFeedEventType | "all")[] = [
  "all",
  "candidate_created",
  "candidate_status_changed",
  "candidate_hired",
  "candidate_document_uploaded",
  "candidate_document_deleted",
  "candidate_document_replaced",
  "recommendation_created",
  "recommendation_duplicate_detected",
  "recommendation_converted",
  "task_completed",
  "vacancy_created",
  "vacancy_closed",
  "security_check_started",
  "security_check_approved",
  "onboarding_created",
  "user_updated",
  "pipeline_updated",
];

const DATE_FILTERS = ["all", "today", "week", "month"] as const;

function ActivityFeedFilters({ filters, users, onChange }: ActivityFeedFiltersProps) {
  const t = useTranslations("commandCenter.activityFeed.filters");

  return (
    <div className="grid gap-3 sm:grid-cols-3">
      <div className="space-y-1.5">
        <label className="text-xs font-medium text-muted-foreground">{t("user")}</label>
        <Select
          value={filters.userId}
          onValueChange={(value) => value && onChange({ ...filters, userId: value })}
        >
          <SelectTrigger className="rounded-xl">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t("allUsers")}</SelectItem>
            {users.map((user) => (
              <SelectItem key={user.id} value={user.id}>
                {user.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-1.5">
        <label className="text-xs font-medium text-muted-foreground">{t("eventType")}</label>
        <Select
          value={filters.eventType}
          onValueChange={(value) =>
            value && onChange({ ...filters, eventType: value as ActivityFeedFiltersState["eventType"] })
          }
        >
          <SelectTrigger className="rounded-xl">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {EVENT_TYPES.map((type) => (
              <SelectItem key={type} value={type}>
                {t(`types.${type}`)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-1.5">
        <label className="text-xs font-medium text-muted-foreground">{t("date")}</label>
        <Select
          value={filters.date}
          onValueChange={(value) =>
            value && onChange({ ...filters, date: value as ActivityFeedFiltersState["date"] })
          }
        >
          <SelectTrigger className="rounded-xl">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {DATE_FILTERS.map((date) => (
              <SelectItem key={date} value={date}>
                {t(`dates.${date}`)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}

export { ActivityFeedFilters };
