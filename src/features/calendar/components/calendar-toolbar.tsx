"use client";

import { format } from "date-fns";
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  CALENDAR_VIEWS,
  CALENDAR_VIEW_LABEL_KEYS,
  type CalendarView,
} from "@/features/calendar/constants/meeting-config";
import { useCalendarUsers } from "@/features/calendar/hooks/use-calendar";
import { useCalendarViewStore } from "@/features/calendar/stores/calendar-view.store";
import type { MeetingStatus, MeetingType } from "@/features/calendar/types/calendar.types";
import { formatPeriodLabel, shiftCalendarDate } from "@/features/calendar/utils/calendar-grid";
import { calendarDateLocale } from "@/features/calendar/utils/date-locale";

const MEETING_TYPES: readonly MeetingType[] = ["initial", "technical", "final", "other"];
const MEETING_STATUSES: readonly MeetingStatus[] = [
  "planned",
  "confirmed",
  "completed",
  "cancelled",
];

export function CalendarToolbar() {
  const t = useTranslations("calendar");
  const locale = calendarDateLocale(useLocale());
  const { users } = useCalendarUsers();
  const { view, date, filters, setView, setDate, setFilters, resetFilters } =
    useCalendarViewStore();

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs value={view} onValueChange={(value) => setView(value as CalendarView)}>
          <TabsList>
            {CALENDAR_VIEWS.map((item) => (
              <TabsTrigger key={item} value={item}>
                {t(CALENDAR_VIEW_LABEL_KEYS[item])}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="icon"
            aria-label={t("previous")}
            disabled={!date}
            onClick={() => setDate(shiftCalendarDate(view, date, -1))}
          >
            <ChevronLeftIcon className="size-4" aria-hidden />
          </Button>
          <span className="min-w-40 text-center text-sm font-medium text-foreground">
            {formatPeriodLabel(view, date, locale)}
          </span>
          <Button
            variant="outline"
            size="icon"
            aria-label={t("next")}
            disabled={!date}
            onClick={() => setDate(shiftCalendarDate(view, date, 1))}
          >
            <ChevronRightIcon className="size-4" aria-hidden />
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setDate(format(new Date(), "yyyy-MM-dd"))}
          >
            {t("today")}
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Select
          value={filters.recruiterId || "all"}
          onValueChange={(value) =>
            setFilters({ recruiterId: value && value !== "all" ? value : "" })
          }
        >
          <SelectTrigger className="w-44" aria-label={t("filters.recruiter")}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t("filters.allRecruiters")}</SelectItem>
            {users.map((user) => (
              <SelectItem key={user.id} value={user.id}>
                {user.fullName}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select
          value={filters.employeeId || "all"}
          onValueChange={(value) =>
            setFilters({ employeeId: value && value !== "all" ? value : "" })
          }
        >
          <SelectTrigger className="w-44" aria-label={t("filters.employee")}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t("filters.allEmployees")}</SelectItem>
            {users.map((user) => (
              <SelectItem key={user.id} value={user.id}>
                {user.fullName}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select
          value={filters.meetingType || "all"}
          onValueChange={(value) =>
            setFilters({
              meetingType: value && value !== "all" ? (value as MeetingType) : "",
            })
          }
        >
          <SelectTrigger className="w-44" aria-label={t("filters.meetingType")}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t("filters.allTypes")}</SelectItem>
            {MEETING_TYPES.map((type) => (
              <SelectItem key={type} value={type}>
                {t(`meetingTypes.${type}`)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select
          value={filters.status || "all"}
          onValueChange={(value) =>
            setFilters({
              status: value && value !== "all" ? (value as MeetingStatus) : "",
            })
          }
        >
          <SelectTrigger className="w-40" aria-label={t("filters.status")}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t("filters.allStatuses")}</SelectItem>
            {MEETING_STATUSES.map((status) => (
              <SelectItem key={status} value={status}>
                {t(`meetingStatuses.${status}`)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Button variant="ghost" size="sm" onClick={resetFilters}>
          {t("filters.clear")}
        </Button>
      </div>
    </div>
  );
}
