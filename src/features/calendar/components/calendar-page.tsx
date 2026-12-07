"use client";

import { useEffect, useMemo } from "react";
import { format } from "date-fns";
import { motion, useReducedMotion } from "framer-motion";
import { useTranslations } from "next-intl";

import { Spinner } from "@/components/ui/spinner";
import { CalendarToolbar } from "@/features/calendar/components/calendar-toolbar";
import { DayView } from "@/features/calendar/components/day-view";
import { MonthView, WeekView } from "@/features/calendar/components/week-view";
import { useCalendarMeetings } from "@/features/calendar/hooks/use-calendar";
import { useCalendarViewStore } from "@/features/calendar/stores/calendar-view.store";
import type { CalendarQuery } from "@/features/calendar/types/calendar.types";
import { getCalendarRange, groupMeetingsByDay } from "@/features/calendar/utils/calendar-grid";
import { fadeIn } from "@/lib/motion/presets";

export function CalendarPage() {
  const t = useTranslations("calendar");
  const prefersReducedMotion = useReducedMotion();
  const { view, date, filters, setDate } = useCalendarViewStore();

  // The anchor is local to the browser; setting it after mount avoids SSR mismatch.
  useEffect(() => {
    if (!date) setDate(format(new Date(), "yyyy-MM-dd"));
  }, [date, setDate]);

  const range = useMemo(() => getCalendarRange(view, date), [view, date]);
  const query = useMemo<CalendarQuery>(
    () => ({
      from: range?.start ?? "",
      to: range?.end ?? "",
      recruiterId: filters.recruiterId || undefined,
      employeeId: filters.employeeId || undefined,
      meetingType: filters.meetingType || undefined,
      status: filters.status || undefined,
    }),
    [range, filters]
  );

  const { data, isLoading, error } = useCalendarMeetings(query, Boolean(range));
  const meetingsByDay = useMemo(() => groupMeetingsByDay(data?.meetings ?? []), [data]);
  const viewProps = {
    date,
    meetingsByDay,
    participantsByMeeting: data?.participantsByMeeting ?? {},
  };

  return (
    <motion.div
      className="space-y-5"
      initial={prefersReducedMotion ? false : "initial"}
      animate={prefersReducedMotion ? undefined : "animate"}
      variants={fadeIn}
    >
      <div className="space-y-1">
        <h2 className="text-2xl font-bold tracking-tight text-foreground">{t("title")}</h2>
        <p className="text-sm text-muted-foreground">{t("subtitle")}</p>
      </div>

      <CalendarToolbar />

      {error ? (
        <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
          {t("errors.loadFailed")}
        </div>
      ) : null}

      {isLoading || !date ? (
        <div className="flex items-center justify-center rounded-xl border border-border p-12">
          <Spinner className="size-5" />
        </div>
      ) : view === "day" ? (
        <DayView {...viewProps} />
      ) : view === "week" ? (
        <WeekView {...viewProps} />
      ) : (
        <MonthView {...viewProps} />
      )}
    </motion.div>
  );
}
