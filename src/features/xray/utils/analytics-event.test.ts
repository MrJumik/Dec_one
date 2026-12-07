import { describe, expect, it } from "vitest";

import {
  normalizeXRayAnalyticsEvent,
  summarizeXRayAnalyticsEvents,
} from "@/features/xray/utils/analytics-event";
import type { XRayAnalyticsEvent } from "@/features/xray/types/xray.types";

describe("X-Ray analytics normalization", () => {
  it("rejects unknown event types", () => {
    expect(normalizeXRayAnalyticsEvent({ type: "unknown" })).toBeNull();
    expect(normalizeXRayAnalyticsEvent(null)).toBeNull();
  });

  it("normalizes and bounds event payloads", () => {
    const event = normalizeXRayAnalyticsEvent({
      type: "search",
      sessionId: "  session-1  ",
      queryHash: "h123",
      mode: "candidates",
      searchPage: -4,
      resultCount: 12.8,
      matchReasons: ["skill match", 7, "location match"],
      filters: {
        name: "Test Technician",
        locations: ["Київ"],
        sources: ["work-ua"],
        mandatorySkillsCount: -2,
        excludeKeywordsCount: 3.6,
      },
    });

    expect(event).not.toBeNull();
    expect(event?.type).toBe("search");
    expect(event?.sessionId).toBe("session-1");
    expect(event?.searchPage).toBe(-4);
    expect(event?.resultCount).toBe(12.8);
    expect(event?.matchReasons).toEqual(["skill match", "location match"]);
    expect(event?.filters).toEqual({
      name: "Test Technician",
      locations: ["Київ"],
      sources: ["work-ua"],
      mandatorySkillsCount: 0,
      excludeKeywordsCount: 3,
    });
  });

  it("summarizes counts per source and event type", () => {
    const events: XRayAnalyticsEvent[] = [
      {
        ts: "2026-11-28T10:00:00.000Z",
        type: "search",
        sourceId: "work-ua",
      },
      {
        ts: "2026-11-28T10:01:00.000Z",
        type: "result_open",
        sourceId: "work-ua",
      },
      {
        ts: "2026-11-28T10:02:00.000Z",
        type: "original_open",
        sourceId: "linkedin",
      },
    ];

    expect(summarizeXRayAnalyticsEvents(events)).toEqual({
      total: 3,
      byType: {
        search: 1,
        result_open: 1,
        original_open: 1,
      },
      searches: 1,
      resultOpens: 1,
      originalOpens: 1,
      uniqueQueries: 0,
      totalResultsFound: 0,
      avgResultsPerSearch: null,
      avgDurationMs: null,
      topOpened: [
        { sourceId: "work-ua", searches: 1, opens: 1, originalOpens: 0 },
        { sourceId: "linkedin", searches: 0, opens: 0, originalOpens: 1 },
      ],
      lastEventAt: "2026-11-28T10:02:00.000Z",
    });
  });

  it("counts searches against every selected source and aggregates search metrics", () => {
    const summary = summarizeXRayAnalyticsEvents([
      {
        ts: "2026-11-28T10:00:00.000Z",
        type: "search",
        queryHash: "h1",
        resultCount: 12,
        durationMs: 1200,
        filters: {
          name: "SMD",
          locations: [],
          sources: ["work-ua", "robota-ua"],
          mandatorySkillsCount: 1,
          excludeKeywordsCount: 0,
        },
      },
      {
        ts: "2026-11-28T10:05:00.000Z",
        type: "search",
        queryHash: "h1",
        resultCount: 8,
        durationMs: 800,
        filters: {
          name: "SMD",
          locations: [],
          sources: ["work-ua"],
          mandatorySkillsCount: 1,
          excludeKeywordsCount: 0,
        },
      },
    ]);

    expect(summary.searches).toBe(2);
    expect(summary.uniqueQueries).toBe(1);
    expect(summary.totalResultsFound).toBe(20);
    expect(summary.avgResultsPerSearch).toBe(10);
    expect(summary.avgDurationMs).toBe(1000);
    expect(summary.topOpened).toEqual([
      { sourceId: "work-ua", searches: 2, opens: 0, originalOpens: 0 },
      { sourceId: "robota-ua", searches: 1, opens: 0, originalOpens: 0 },
    ]);
  });
});
