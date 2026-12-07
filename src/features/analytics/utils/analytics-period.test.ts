import { describe, expect, it } from "vitest";

import {
  isOccurredInPeriod,
  resolveAnalyticsPeriod,
} from "@/features/analytics/utils/analytics-period";

const now = new Date("2026-11-27T14:30:00.000Z");

describe("analytics periods", () => {
  it("resolves a single UTC day", () => {
    expect(resolveAnalyticsPeriod({ preset: "day", date: "2026-11-10", now })).toEqual({
      from: "2026-11-10T00:00:00.000Z",
      to: "2026-11-10T23:59:59.999Z",
    });
  });

  it("resolves a range with inclusive day boundaries", () => {
    expect(resolveAnalyticsPeriod({ preset: "range", from: "2026-11-01", to: "2026-11-05", now })).toEqual({
      from: "2026-11-01T00:00:00.000Z",
      to: "2026-11-05T23:59:59.999Z",
    });
  });

  it("resolves month, several months, quarter and year", () => {
    expect(resolveAnalyticsPeriod({ preset: "month", now })).toEqual({
      from: "2026-11-01T00:00:00.000Z",
      to: "2026-11-30T23:59:59.999Z",
    });
    expect(resolveAnalyticsPeriod({ preset: "months", monthCount: 3, now })).toEqual({
      from: "2026-09-01T00:00:00.000Z",
      to: "2026-11-30T23:59:59.999Z",
    });
    expect(resolveAnalyticsPeriod({ preset: "quarter", now })).toEqual({
      from: "2026-10-01T00:00:00.000Z",
      to: "2026-12-31T23:59:59.999Z",
    });
    expect(resolveAnalyticsPeriod({ preset: "year", now })).toEqual({
      from: "2026-01-01T00:00:00.000Z",
      to: "2026-12-31T23:59:59.999Z",
    });
  });

  it("keeps explicit custom boundaries", () => {
    expect(
      resolveAnalyticsPeriod({
        preset: "custom",
        customFrom: "2026-01-05T08:00:00.000Z",
        customTo: "2026-01-05T18:00:00.000Z",
        now,
      })
    ).toEqual({
      from: "2026-01-05T08:00:00.000Z",
      to: "2026-01-05T18:00:00.000Z",
    });
  });

  it("includes both period boundaries", () => {
    const period = resolveAnalyticsPeriod({ preset: "day", date: "2026-11-10" });
    expect(isOccurredInPeriod(period.from, period)).toBe(true);
    expect(isOccurredInPeriod(period.to, period)).toBe(true);
    expect(isOccurredInPeriod("2026-11-11T00:00:00.000Z", period)).toBe(false);
  });
});
