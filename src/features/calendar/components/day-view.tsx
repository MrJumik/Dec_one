"use client";

import { useLocale, useTranslations } from "next-intl";

import { MeetingCard } from "@/features/calendar/components/meeting-card";
import type { CalendarViewProps } from "@/features/calendar/components/calendar-view-props";
import { formatDayLabel } from "@/features/calendar/utils/calendar-grid";
import { calendarDateLocale } from "@/features/calendar/utils/date-locale";

export function DayView({ date, meetingsByDay, participantsByMeeting }: CalendarViewProps) {
  const t = useTranslations("calendar");
  const locale = calendarDateLocale(useLocale());
  const meetings = meetingsByDay.get(date) ?? [];

  return (
    <div className="space-y-3">
      <h3 className="text-sm font-semibold text-foreground">{formatDayLabel(date, locale)}</h3>
      {meetings.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-muted/30 p-8 text-center">
          <p className="text-sm font-medium">{t("empty.title")}</p>
          <p className="mt-1 text-xs text-muted-foreground">{t("empty.description")}</p>
        </div>
      ) : (
        <div className="grid gap-2 md:grid-cols-2 xl:grid-cols-3">
          {meetings.map((meeting) => (
            <MeetingCard
              key={meeting.id}
              meeting={meeting}
              participants={participantsByMeeting[meeting.id] ?? []}
            />
          ))}
        </div>
      )}
    </div>
  );
}
