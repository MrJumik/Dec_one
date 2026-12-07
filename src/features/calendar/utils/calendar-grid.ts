import {
  addDays,
  addMonths,
  addWeeks,
  eachDayOfInterval,
  endOfDay,
  endOfMonth,
  endOfWeek,
  format,
  isValid,
  type Locale,
  parseISO,
  startOfDay,
  startOfMonth,
  startOfWeek,
} from "date-fns";

import type { CalendarView } from "@/features/calendar/constants/meeting-config";
import type { Meeting, TimeInterval } from "@/features/calendar/types/calendar.types";

const WEEK_STARTS_ON = 1 as const;
const DATE_FORMAT = "yyyy-MM-dd";

/** Local-day boundaries converted to UTC ISO strings for the PostgreSQL query. */
export function getCalendarRange(view: CalendarView, date: string): TimeInterval | null {
  if (!date) return null;
  const anchor = parseISO(date);
  if (!isValid(anchor)) return null;

  let start: Date;
  let end: Date;
  if (view === "day") {
    start = startOfDay(anchor);
    end = endOfDay(anchor);
  } else if (view === "week") {
    start = startOfWeek(anchor, { weekStartsOn: WEEK_STARTS_ON });
    end = endOfWeek(anchor, { weekStartsOn: WEEK_STARTS_ON });
  } else {
    start = startOfMonth(anchor);
    end = endOfMonth(anchor);
  }

  return { start: start.toISOString(), end: end.toISOString() };
}

export function shiftCalendarDate(
  view: CalendarView,
  date: string,
  direction: -1 | 1
): string {
  const anchor = parseISO(date);
  if (!isValid(anchor)) return date;

  const shifted =
    view === "day"
      ? addDays(anchor, direction)
      : view === "week"
        ? addWeeks(anchor, direction)
        : addMonths(anchor, direction);
  return format(shifted, DATE_FORMAT);
}

export function getCalendarDays(view: CalendarView, date: string): string[] {
  const anchor = parseISO(date);
  if (!isValid(anchor)) return [];

  if (view === "day") return [format(anchor, DATE_FORMAT)];

  const start = view === "week"
    ? startOfWeek(anchor, { weekStartsOn: WEEK_STARTS_ON })
    : startOfWeek(startOfMonth(anchor), { weekStartsOn: WEEK_STARTS_ON });
  const end = view === "week"
    ? endOfWeek(anchor, { weekStartsOn: WEEK_STARTS_ON })
    : endOfWeek(endOfMonth(anchor), { weekStartsOn: WEEK_STARTS_ON });

  return eachDayOfInterval({ start, end }).map((day) => format(day, DATE_FORMAT));
}

export function groupMeetingsByDay(meetings: readonly Meeting[]): Map<string, Meeting[]> {
  const grouped = new Map<string, Meeting[]>();

  for (const meeting of meetings) {
    const key = format(new Date(meeting.startsAt), DATE_FORMAT);
    const list = grouped.get(key) ?? [];
    list.push(meeting);
    grouped.set(key, list);
  }

  for (const list of grouped.values()) {
    list.sort((left, right) => Date.parse(left.startsAt) - Date.parse(right.startsAt));
  }
  return grouped;
}

export function formatMeetingTime(startsAt: string): string {
  return format(new Date(startsAt), "HH:mm");
}

export function formatDayLabel(date: string, locale?: Locale): string {
  const parsed = parseISO(date);
  return isValid(parsed) ? format(parsed, "EEEE, d MMMM", { locale }) : date;
}

export function formatPeriodLabel(view: CalendarView, date: string, locale?: Locale): string {
  const anchor = parseISO(date);
  if (!isValid(anchor)) return date;

  if (view === "day") return format(anchor, "d MMMM yyyy", { locale });
  if (view === "week") {
    const start = startOfWeek(anchor, { weekStartsOn: WEEK_STARTS_ON });
    const end = endOfWeek(anchor, { weekStartsOn: WEEK_STARTS_ON });
    return `${format(start, "d MMM", { locale })} – ${format(end, "d MMM yyyy", { locale })}`;
  }
  return format(anchor, "MMMM yyyy", { locale });
}
