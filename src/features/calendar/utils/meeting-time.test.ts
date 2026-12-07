import { describe, expect, it } from "vitest";

import {
  computeEndsAt,
  intervalDurationMinutes,
  intervalsOverlap,
  isValidIsoDateTime,
  toUtcIso,
} from "@/features/calendar/utils/meeting-time";

describe("meeting time helpers", () => {
  it("derives the end from the real start and duration", () => {
    expect(computeEndsAt("2026-01-01T10:00:00.000Z", 45)).toBe("2026-01-01T10:45:00.000Z");
    expect(computeEndsAt("2026-01-01T10:00:00.000Z", 60)).toBe("2026-01-01T11:00:00.000Z");
  });

  it("rejects invalid starts and durations", () => {
    expect(() => computeEndsAt("not-a-date", 30)).toThrow();
    expect(() => computeEndsAt("2026-01-01T10:00:00.000Z", 0)).toThrow();
    expect(isValidIsoDateTime("2026-01-01T10:00:00.000Z")).toBe(true);
    expect(isValidIsoDateTime("2026-13-99")).toBe(false);
  });

  it("normalizes browser datetime-local values to UTC", () => {
    expect(toUtcIso("2026-01-01T10:00")).toBe(new Date("2026-01-01T10:00").toISOString());
    expect(toUtcIso("invalid")).toBeNull();
  });

  it("detects overlaps and interval length", () => {
    expect(
      intervalsOverlap(
        { start: "2026-01-01T10:00:00.000Z", end: "2026-01-01T11:00:00.000Z" },
        { start: "2026-01-01T10:30:00.000Z", end: "2026-01-01T11:30:00.000Z" }
      )
    ).toBe(true);
    expect(
      intervalDurationMinutes({
        start: "2026-01-01T10:00:00.000Z",
        end: "2026-01-01T10:45:00.000Z",
      })
    ).toBe(45);
  });
});
