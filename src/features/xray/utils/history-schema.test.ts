import { describe, expect, it } from "vitest";

import {
  normalizeXRayHistoryList,
  parseXRayHistoryItem,
  prependXRayHistoryItem,
  removeXRayHistoryItem,
  XRAY_HISTORY_LIMIT,
} from "@/features/xray/utils/history-schema";
import type { XRayHistoryItem } from "@/features/xray/types/xray.types";

function historyItem(overrides: Partial<XRayHistoryItem> = {}): XRayHistoryItem {
  return {
    id: "history-1",
    name: "Test Technician",
    skills: ["SMD"],
    mandatorySkills: ["SMD"],
    optionalSkills: [],
    exactMandatorySkills: true,
    exactOptionalSkills: false,
    locations: ["Київ"],
    sources: ["work-ua"],
    createdAt: "2026-11-28T10:00:00.000Z",
    mode: "candidates",
    excludeKeywords: ["recruiter"],
    ...overrides,
  };
}

describe("X-Ray history schema", () => {
  it("parses a valid history item without mutating its values", () => {
    expect(parseXRayHistoryItem(historyItem())).toEqual(historyItem());
  });

  it("rejects malformed items", () => {
    expect(parseXRayHistoryItem(null)).toBeNull();
    expect(parseXRayHistoryItem({ id: "1" })).toBeNull();
    expect(
      parseXRayHistoryItem(historyItem({ locations: "Київ" as never }))
    ).toBeNull();
  });

  it("sanitizes sources and falls back to the candidate mode", () => {
    const parsed = parseXRayHistoryItem(
      historyItem({ mode: "unknown" as never, sources: ["work-ua", "web", "bad"] as never })
    );

    expect(parsed?.mode).toBe("candidates");
    expect(parsed?.sources).toEqual(["work-ua"]);
    expect(parsed?.excludeKeywords).toEqual(["recruiter"]);
  });

  it("normalizes a list to the supported history size", () => {
    const items = Array.from({ length: XRAY_HISTORY_LIMIT + 2 }, (_, index) =>
      historyItem({ id: `history-${index}` })
    );

    expect(normalizeXRayHistoryList(items)).toHaveLength(XRAY_HISTORY_LIMIT);
    expect(normalizeXRayHistoryList("not a list")).toEqual([]);
  });

  it("prepends and removes only the requested item", () => {
    const first = historyItem({ id: "first" });
    const second = historyItem({ id: "second" });
    const third = historyItem({ id: "third" });

    expect(prependXRayHistoryItem([first, second], third).map((item) => item.id)).toEqual([
      "third",
      "first",
      "second",
    ]);
    expect(removeXRayHistoryItem([first, second], "first").map((item) => item.id)).toEqual([
      "second",
    ]);
  });
});
