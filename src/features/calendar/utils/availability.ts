import type {
  AvailabilityStatus,
  CommonSlotResult,
  TimeInterval,
} from "@/features/calendar/types/calendar.types";
import {
  intervalDurationMinutes,
  isValidInterval,
} from "@/features/calendar/utils/meeting-time";

function time(value: string): number {
  return Date.parse(value);
}

/** Sorts and coalesces overlapping or touching busy intervals. */
export function mergeIntervals(intervals: readonly TimeInterval[]): TimeInterval[] {
  const sorted = intervals
    .filter(isValidInterval)
    .map((interval) => ({ start: interval.start, end: interval.end }))
    .sort((left, right) => time(left.start) - time(right.start) || time(left.end) - time(right.end));

  const result: TimeInterval[] = [];
  for (const interval of sorted) {
    const last = result[result.length - 1];
    if (last && time(interval.start) <= time(last.end)) {
      if (time(interval.end) > time(last.end)) last.end = interval.end;
      continue;
    }
    result.push(interval);
  }

  return result;
}

export function intersectIntervals(
  left: readonly TimeInterval[],
  right: readonly TimeInterval[]
): TimeInterval[] {
  const result: TimeInterval[] = [];
  for (const a of left) {
    for (const b of right) {
      const start = Math.max(time(a.start), time(b.start));
      const end = Math.min(time(a.end), time(b.end));
      if (end > start) {
        result.push({ start: new Date(start).toISOString(), end: new Date(end).toISOString() });
      }
    }
  }
  return mergeIntervals(result);
}

/** Removes busy intervals from a window, returning the remaining free parts. */
export function subtractIntervals(
  window: TimeInterval,
  busy: readonly TimeInterval[]
): TimeInterval[] {
  let free: TimeInterval[] = isValidInterval(window) ? [{ ...window }] : [];

  for (const busyInterval of mergeIntervals(busy)) {
    const next: TimeInterval[] = [];
    for (const slot of free) {
      if (time(busyInterval.end) <= time(slot.start) || time(busyInterval.start) >= time(slot.end)) {
        next.push(slot);
        continue;
      }
      if (time(busyInterval.start) > time(slot.start)) {
        next.push({ start: slot.start, end: new Date(time(busyInterval.start)).toISOString() });
      }
      if (time(busyInterval.end) < time(slot.end)) {
        next.push({ start: new Date(time(busyInterval.end)).toISOString(), end: slot.end });
      }
    }
    free = next;
  }

  return free.filter(isValidInterval);
}

export interface FindCommonSlotsInput {
  window: TimeInterval;
  durationMinutes: number;
  /** Only verified participants may constrain the results. */
  availability: readonly {
    participantId: string;
    status: AvailabilityStatus;
    busy: readonly TimeInterval[];
  }[];
  maxSlots?: number;
}

/**
 * Finds non-overlapping slots that fit every participant whose free/busy was
 * actually checked. Unverified participants are reported as warnings, never as
 * free, and never silently dropped from the user-facing result.
 */
export function findCommonSlots(input: FindCommonSlotsInput): CommonSlotResult {
  const warnings = input.availability
    .filter((participant) => participant.status !== "available" && participant.status !== "busy")
    .map((participant) => ({ participantId: participant.participantId, status: participant.status }));

  const verified = input.availability.filter(
    (participant) => participant.status === "available" || participant.status === "busy"
  );

  let free: TimeInterval[] = [input.window];
  for (const participant of verified) {
    free = intersectIntervals(free, subtractIntervals(input.window, participant.busy));
  }

  const limit = Math.max(1, input.maxSlots ?? 12);
  const slots: TimeInterval[] = [];
  for (const interval of free) {
    if (intervalDurationMinutes(interval) < input.durationMinutes) continue;

    let cursor = time(interval.start);
    const end = time(interval.end);
    while (cursor + input.durationMinutes * 60_000 <= end && slots.length < limit) {
      const next = cursor + input.durationMinutes * 60_000;
      slots.push({
        start: new Date(cursor).toISOString(),
        end: new Date(next).toISOString(),
      });
      cursor = next;
    }
    if (slots.length >= limit) break;
  }

  return { slots, warnings };
}
