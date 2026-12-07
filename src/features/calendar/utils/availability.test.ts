import { describe, expect, it } from "vitest";

import {
  findCommonSlots,
  intersectIntervals,
  mergeIntervals,
  subtractIntervals,
} from "@/features/calendar/utils/availability";

const window = {
  start: "2026-01-01T09:00:00.000Z",
  end: "2026-01-01T12:00:00.000Z",
};

describe("availability helpers", () => {
  it("merges overlapping and touching busy intervals", () => {
    expect(
      mergeIntervals([
        { start: "2026-01-01T10:00:00.000Z", end: "2026-01-01T11:00:00.000Z" },
        { start: "2026-01-01T10:30:00.000Z", end: "2026-01-01T11:30:00.000Z" },
        { start: "2026-01-01T11:30:00.000Z", end: "2026-01-01T12:00:00.000Z" },
      ])
    ).toEqual([
      { start: "2026-01-01T10:00:00.000Z", end: "2026-01-01T12:00:00.000Z" },
    ]);
  });

  it("subtracts busy intervals from a window", () => {
    expect(
      subtractIntervals(window, [
        { start: "2026-01-01T10:30:00.000Z", end: "2026-01-01T11:00:00.000Z" },
      ])
    ).toEqual([
      { start: "2026-01-01T09:00:00.000Z", end: "2026-01-01T10:30:00.000Z" },
      { start: "2026-01-01T11:00:00.000Z", end: "2026-01-01T12:00:00.000Z" },
    ]);
  });

  it("intersects free intervals across verified participants and warns about the rest", () => {
    const result = findCommonSlots({
      window,
      durationMinutes: 30,
      availability: [
        {
          participantId: "recruiter",
          status: "busy",
          busy: [{ start: "2026-01-01T10:00:00.000Z", end: "2026-01-01T11:00:00.000Z" }],
        },
        {
          participantId: "interviewer",
          status: "available",
          busy: [{ start: "2026-01-01T11:30:00.000Z", end: "2026-01-01T12:00:00.000Z" }],
        },
        {
          participantId: "external",
          status: "unverified",
          busy: [],
        },
      ],
    });

    expect(result.slots.map((slot) => slot.start)).toEqual([
      "2026-01-01T09:00:00.000Z",
      "2026-01-01T09:30:00.000Z",
      "2026-01-01T11:00:00.000Z",
    ]);
    expect(result.warnings).toEqual([{ participantId: "external", status: "unverified" }]);
  });

  it("never treats missing availability as confirmed free time", () => {
    const result = findCommonSlots({
      window,
      durationMinutes: 60,
      availability: [{ participantId: "external", status: "access_denied", busy: [] }],
      maxSlots: 3,
    });

    expect(result.slots).toHaveLength(3);
    expect(result.warnings).toEqual([{ participantId: "external", status: "access_denied" }]);
  });

  it("returns no slots when verified participants cover the whole window", () => {
    expect(
      findCommonSlots({
        window,
        durationMinutes: 30,
        availability: [{ participantId: "recruiter", status: "busy", busy: [window] }],
      }).slots
    ).toEqual([]);

    expect(
      intersectIntervals(
        [window],
        [{ start: "2026-01-01T13:00:00.000Z", end: "2026-01-01T14:00:00.000Z" }]
      )
    ).toEqual([]);
  });
});
