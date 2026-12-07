import { describe, expect, it } from "vitest";

import {
  formatMeetingTime,
  getCalendarDays,
  getCalendarRange,
  groupMeetingsByDay,
  shiftCalendarDate,
} from "@/features/calendar/utils/calendar-grid";
import type { Meeting } from "@/features/calendar/types/calendar.types";

function meeting(id: string, startsAt: string): Meeting {
  return {
    id,
    candidateId: null,
    vacancyId: null,
    vacancyTitle: null,
    organizerUserId: "user-1",
    meetingType: "initial",
    status: "planned",
    startsAt,
    endsAt: new Date(Date.parse(startsAt) + 30 * 60_000).toISOString(),
    durationMinutes: 30,
    timezone: "UTC",
    description: null,
    googleEventId: null,
    googleMeetUrl: null,
    createdByUserId: "user-1",
    updatedByUserId: "user-1",
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    confirmedAt: null,
    completedAt: null,
    cancelledAt: null,
    dedupeKey: `meeting|${id}`,
  };
}

describe("calendar grid helpers", () => {
  it("returns local day, week and month ranges as ISO UTC", () => {
    const day = getCalendarRange("day", "2026-01-15");
    expect(day).not.toBeNull();
    expect(day?.start).toBe(new Date(2026, 0, 15, 0, 0, 0, 0).toISOString());
    expect(day?.end).toBe(new Date(2026, 0, 15, 23, 59, 59, 999).toISOString());

    const week = getCalendarRange("week", "2026-01-15");
    expect(week?.start).toBe(new Date(2026, 0, 12, 0, 0, 0, 0).toISOString());
    expect(week?.end).toBe(new Date(2026, 0, 18, 23, 59, 59, 999).toISOString());

    const month = getCalendarRange("month", "2026-02-10");
    expect(month?.start).toBe(new Date(2026, 1, 1, 0, 0, 0, 0).toISOString());
    expect(month?.end).toBe(new Date(2026, 1, 28, 23, 59, 59, 999).toISOString());
  });

  it("builds Monday-first week and full month grids", () => {
    expect(getCalendarDays("week", "2026-01-15")).toEqual([
      "2026-01-12",
      "2026-01-13",
      "2026-01-14",
      "2026-01-15",
      "2026-01-16",
      "2026-01-17",
      "2026-01-18",
    ]);
    expect(getCalendarDays("day", "2026-01-15")).toEqual(["2026-01-15"]);
    const monthDays = getCalendarDays("month", "2026-02-10");
    expect(monthDays.length).toBeGreaterThanOrEqual(35);
    expect(monthDays.length).toBeLessThanOrEqual(42);
    expect(monthDays).toContain("2026-02-01");
    expect(monthDays).toContain("2026-02-28");
  });

  it("shifts the anchor by the active view", () => {
    expect(shiftCalendarDate("day", "2026-01-15", 1)).toBe("2026-01-16");
    expect(shiftCalendarDate("week", "2026-01-15", -1)).toBe("2026-01-08");
    expect(shiftCalendarDate("month", "2026-01-15", 1)).toBe("2026-02-15");
  });

  it("groups meetings by local calendar day in chronological order", () => {
    const grouped = groupMeetingsByDay([
      meeting("later", new Date(2026, 0, 15, 14, 0).toISOString()),
      meeting("earlier", new Date(2026, 0, 15, 9, 30).toISOString()),
      meeting("other", new Date(2026, 0, 16, 10, 0).toISOString()),
    ]);

    expect([...grouped.keys()]).toEqual(["2026-01-15", "2026-01-16"]);
    expect(grouped.get("2026-01-15")?.map((item) => item.id)).toEqual(["earlier", "later"]);
    expect(formatMeetingTime(grouped.get("2026-01-15")![1].startsAt)).toBe("14:00");
  });
});
