import {
  endOfDay,
  endOfQuarter,
  endOfYear,
  isWithinInterval,
  startOfDay,
  startOfQuarter,
  startOfWeek,
  startOfYear,
  subMonths,
} from "date-fns";

import type { StatisticsDatePreset } from "@/features/statistics/types/statistics.types";

export function resolveStatisticsDateRange(
  preset: StatisticsDatePreset,
  customFrom: string,
  customTo: string
): { from: Date; to: Date } {
  const now = new Date();

  switch (preset) {
    case "today":
      return { from: startOfDay(now), to: endOfDay(now) };
    case "week":
      return { from: startOfWeek(now, { weekStartsOn: 1 }), to: endOfDay(now) };
    case "month":
      return { from: subMonths(now, 1), to: endOfDay(now) };
    case "quarter":
      return { from: startOfQuarter(now), to: endOfQuarter(now) };
    case "year":
      return { from: startOfYear(now), to: endOfYear(now) };
    case "custom": {
      const from = customFrom ? startOfDay(new Date(customFrom)) : subMonths(now, 1);
      const to = customTo ? endOfDay(new Date(customTo)) : endOfDay(now);
      return from <= to ? { from, to } : { from: to, to: from };
    }
    default:
      return { from: subMonths(now, 1), to: endOfDay(now) };
  }
}

export function isDateInStatisticsRange(
  isoDate: string,
  range: { from: Date; to: Date }
): boolean {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) {
    return false;
  }

  return isWithinInterval(date, { start: range.from, end: range.to });
}
