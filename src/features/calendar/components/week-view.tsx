"use client";

import { format, parseISO } from "date-fns";
import { useLocale, useTranslations } from "next-intl";

import { MeetingCard } from "@/features/calendar/components/meeting-card";
import type { CalendarViewProps } from "@/features/calendar/components/calendar-view-props";
import { getCalendarDays } from "@/features/calendar/utils/calendar-grid";
import { calendarDateLocale } from "@/features/calendar/utils/date-locale";

export function WeekView({ date, meetingsByDay, participantsByMeeting }: CalendarViewProps) {
  const locale = calendarDateLocale(useLocale());
  const days = getCalendarDays("week", date);
  const today = format(new Date(), "yyyy-MM-dd");

  return (
    <div className="grid gap-2 md:grid-cols-7">
      {days.map((day) => {
        const meetings = meetingsByDay.get(day) ?? [];
        return (
          <section
            key={day}
            className={`min-h-52 rounded-xl border p-2 ${
              day === today ? "border-primary/40 bg-primary/5" : "border-border bg-muted/20"
            }`}
            aria-label={day}
          >
            <header className="mb-2 flex items-baseline justify-between">
              <span className="text-xs font-semibold text-foreground">
                {format(parseISO(day), "EEE d", { locale })}
              </span>
              {meetings.length > 0 ? (
                <span className="text-[10px] text-muted-foreground">{meetings.length}</span>
              ) : null}
            </header>
            <div className="space-y-1.5">
              {meetings.map((meeting) => (
                <MeetingCard
                  key={meeting.id}
                  meeting={meeting}
                  participants={participantsByMeeting[meeting.id] ?? []}
                  compact
                />
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}

export function MonthView({ date, meetingsByDay, participantsByMeeting }: CalendarViewProps) {
  const t = useTranslations("calendar");
  const weekdays = t.raw("weekdays") as string[];
  const days = getCalendarDays("month", date);
  const anchorMonth = format(parseISO(date), "yyyy-MM");
  const today = format(new Date(), "yyyy-MM-dd");

  return (
    <div className="overflow-hidden rounded-xl border border-border">
      <div className="grid grid-cols-7 border-b border-border bg-muted/40">
        {weekdays.map((label) => (
          <div key={label} className="px-2 py-1.5 text-center text-[11px] font-medium text-muted-foreground">
            {label}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7">
        {days.map((day) => {
          const meetings = meetingsByDay.get(day) ?? [];
          const outsideMonth = !day.startsWith(anchorMonth);
          return (
            <section
              key={day}
              className={`min-h-24 border-b border-r border-border p-1.5 last:border-r-0 ${
                outsideMonth ? "bg-muted/20 opacity-60" : "bg-card"
              } ${day === today ? "ring-1 ring-inset ring-primary/40" : ""}`}
              aria-label={day}
            >
              <div className="mb-1 text-[11px] font-medium text-muted-foreground">
                {format(parseISO(day), "d")}
              </div>
              <div className="space-y-1">
                {meetings.slice(0, 3).map((meeting) => (
                  <MeetingCard
                    key={meeting.id}
                    meeting={meeting}
                    participants={participantsByMeeting[meeting.id] ?? []}
                    compact
                  />
                ))}
                {meetings.length > 3 ? (
                  <p className="px-1 text-[10px] text-muted-foreground">
                    +{meetings.length - 3} {t("meeting")}
                  </p>
                ) : null}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
