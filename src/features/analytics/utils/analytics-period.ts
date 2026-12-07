import {
  addDays,
  endOfMonth,
  endOfQuarter,
  endOfYear,
  format,
  parseISO,
  startOfMonth,
  startOfQuarter,
  startOfYear,
  subMonths,
} from "date-fns";

import type { AnalyticsPeriod } from "@/features/analytics/types/analytics.types";

export type AnalyticsPeriodPreset =
  | "day"
  | "range"
  | "month"
  | "months"
  | "quarter"
  | "year"
  | "custom";

export interface AnalyticsPeriodInput {
  preset: AnalyticsPeriodPreset;
  /** ISO date (`yyyy-MM-dd`) for `day`. */
  date?: string;
  /** ISO date boundaries for `range` and `months`. */
  from?: string;
  to?: string;
  /** Number of calendar months for `months`; defaults to 3. */
  monthCount?: number;
  /** Full ISO boundaries for `custom`. */
  customFrom?: string;
  customTo?: string;
  now?: Date;
}

function utcDayBounds(date: Date): AnalyticsPeriod {
  const day = format(date, "yyyy-MM-dd");
  return {
    from: `${day}T00:00:00.000Z`,
    to: `${day}T23:59:59.999Z`,
  };
}

function rangeBounds(from: string | undefined, to: string | undefined): AnalyticsPeriod | null {
  if (!from || !to) return null;
  const start = parseISO(from);
  const end = parseISO(to);
  if (!Number.isFinite(start.getTime()) || !Number.isFinite(end.getTime())) return null;

  return {
    from: `${format(start, "yyyy-MM-dd")}T00:00:00.000Z`,
    to: `${format(end, "yyyy-MM-dd")}T23:59:59.999Z`,
  };
}

/** UTC-day boundaries keep ISO strings comparable without locale drift. */
export function resolveAnalyticsPeriod(input: AnalyticsPeriodInput): AnalyticsPeriod {
  const now = input.now ?? new Date();

  switch (input.preset) {
    case "day":
      return utcDayBounds(input.date ? parseISO(input.date) : now);
    case "range": {
      const bounds = rangeBounds(input.from, input.to);
      if (bounds) return bounds;
      return {
        from: utcDayBounds(addDays(now, -6)).from,
        to: utcDayBounds(now).to,
      };
    }
    case "month":
      return {
        from: `${format(startOfMonth(now), "yyyy-MM-dd")}T00:00:00.000Z`,
        to: `${format(endOfMonth(now), "yyyy-MM-dd")}T23:59:59.999Z`,
      };
    case "months": {
      const count = Math.min(24, Math.max(1, input.monthCount ?? 3));
      return {
        from: `${format(startOfMonth(subMonths(now, count - 1)), "yyyy-MM-dd")}T00:00:00.000Z`,
        to: `${format(endOfMonth(now), "yyyy-MM-dd")}T23:59:59.999Z`,
      };
    }
    case "quarter":
      return {
        from: `${format(startOfQuarter(now), "yyyy-MM-dd")}T00:00:00.000Z`,
        to: `${format(endOfQuarter(now), "yyyy-MM-dd")}T23:59:59.999Z`,
      };
    case "year":
      return {
        from: `${format(startOfYear(now), "yyyy-MM-dd")}T00:00:00.000Z`,
        to: `${format(endOfYear(now), "yyyy-MM-dd")}T23:59:59.999Z`,
      };
    case "custom":
      return {
        from: input.customFrom ?? input.from ?? `${format(now, "yyyy-MM-dd")}T00:00:00.000Z`,
        to: input.customTo ?? input.to ?? `${format(now, "yyyy-MM-dd")}T23:59:59.999Z`,
      };
  }
}

export function isOccurredInPeriod(
  occurredAt: string,
  period: AnalyticsPeriod
): boolean {
  return occurredAt >= period.from && occurredAt <= period.to;
}
