import type { TimeInterval } from "@/features/calendar/types/calendar.types";

export function isValidIsoDateTime(value: string): boolean {
  return typeof value === "string" && Number.isFinite(Date.parse(value));
}

/** Ends are derived from the real start; they are never accepted from the browser. */
export function computeEndsAt(startsAt: string, durationMinutes: number): string {
  if (!isValidIsoDateTime(startsAt) || !Number.isInteger(durationMinutes) || durationMinutes <= 0) {
    throw new Error("Invalid meeting start or duration.");
  }

  return new Date(Date.parse(startsAt) + durationMinutes * 60_000).toISOString();
}

export function isValidInterval(interval: TimeInterval): boolean {
  const start = Date.parse(interval.start);
  const end = Date.parse(interval.end);
  return Number.isFinite(start) && Number.isFinite(end) && end > start;
}

export function intervalsOverlap(left: TimeInterval, right: TimeInterval): boolean {
  return Date.parse(left.start) < Date.parse(right.end) && Date.parse(right.start) < Date.parse(left.end);
}

export function intervalDurationMinutes(interval: TimeInterval): number {
  return Math.round((Date.parse(interval.end) - Date.parse(interval.start)) / 60_000);
}

export function toUtcIso(value: string): string | null {
  const parsed = Date.parse(value);
  return Number.isFinite(parsed) ? new Date(parsed).toISOString() : null;
}
