import { describe, expect, it } from "vitest";

import {
  isIsoDateValue,
  normalizeAnalyticsBoundary,
} from "@/features/analytics/utils/analytics-date";

describe("analytics date values", () => {
  it("accepts real calendar dates and timezone-qualified datetimes", () => {
    expect(isIsoDateValue("2026-01-31")).toBe(true);
    expect(isIsoDateValue("2026-01-05T09:00:00.000Z")).toBe(true);
    expect(isIsoDateValue("2026-01-05T09:00:00+02:00")).toBe(true);
  });

  it("rejects invalid or timezone-less values", () => {
    expect(isIsoDateValue("2026-02-30")).toBe(false);
    expect(isIsoDateValue("2026-01-05T09:00:00")).toBe(false);
    expect(isIsoDateValue("05.01.2026")).toBe(false);
    expect(isIsoDateValue(null)).toBe(false);
  });

  it("expands date-only period boundaries", () => {
    expect(normalizeAnalyticsBoundary("2026-01-01", "from")).toBe("2026-01-01T00:00:00.000Z");
    expect(normalizeAnalyticsBoundary("2026-01-31", "to")).toBe("2026-01-31T23:59:59.999Z");
    expect(normalizeAnalyticsBoundary("2026-01-05T09:00:00.000Z", "from")).toBe(
      "2026-01-05T09:00:00.000Z"
    );
  });
});
