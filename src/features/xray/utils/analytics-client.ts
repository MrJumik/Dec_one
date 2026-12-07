"use client";

import type {
  XRaySearchFilters,
  XRaySearchResult,
} from "@/features/xray/types/xray.types";

const XRAY_ANALYTICS_ENDPOINT = "/api/xray/analytics";

let sessionId: string | null = null;

function getSessionId(): string {
  if (!sessionId) {
    sessionId =
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : `session-${Date.now()}`;
  }
  return sessionId;
}

function simpleHash(value: string): string {
  let hash = 0;
  for (let index = 0; index < value.length; index += 1) {
    hash = (hash * 31 + value.charCodeAt(index)) | 0;
  }
  return `h${(hash >>> 0).toString(16)}`;
}

export function buildXRayQueryHash(filters: XRaySearchFilters): string {
  return simpleHash(
    JSON.stringify({
      mode: filters.mode,
      name: filters.name.trim().toLocaleLowerCase("uk"),
      mandatory: filters.mandatorySkills.map((skill) =>
        skill.toLocaleLowerCase("uk")
      ),
      locations: filters.locations.map((location) =>
        location.toLocaleLowerCase("uk")
      ),
      sources: [...filters.sources].sort(),
      exclude: (filters.excludeKeywords ?? []).map((keyword) =>
        keyword.toLocaleLowerCase("uk")
      ),
    })
  );
}

type TrackPayload = Record<string, unknown>;

function trackXRayEvent(
  type: "search" | "result_open" | "original_open",
  payload: TrackPayload
): void {
  try {
    const body = JSON.stringify({
      type,
      sessionId: getSessionId(),
      ...payload,
    });

    if (typeof navigator !== "undefined" && "sendBeacon" in navigator) {
      navigator.sendBeacon(
        XRAY_ANALYTICS_ENDPOINT,
        new Blob([body], { type: "application/json" })
      );
      return;
    }

    void fetch(XRAY_ANALYTICS_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
      keepalive: true,
    });
  } catch {
    // Analytics must never interrupt the search experience.
  }
}

export function trackXRaySearchPerformed(
  filters: XRaySearchFilters,
  meta: { resultCount: number; durationMs: number }
): void {
  trackXRayEvent("search", {
    queryHash: buildXRayQueryHash(filters),
    mode: filters.mode,
    filters: {
      name: filters.name,
      locations: filters.locations,
      sources: filters.sources,
      mandatorySkillsCount: filters.mandatorySkills.length,
      excludeKeywordsCount: (filters.excludeKeywords ?? []).length,
    },
    resultCount: meta.resultCount,
    durationMs: meta.durationMs,
  });
}

export function trackXRayResultOpen(
  filters: XRaySearchFilters,
  result: XRaySearchResult,
  position: number
): void {
  trackXRayEvent("result_open", {
    queryHash: buildXRayQueryHash(filters),
    mode: filters.mode,
    resultId: result.id,
    url: result.url,
    sourceId: result.sourceId,
    sourceLabel: result.sourceLabel,
    searchPage: result.searchPage,
    position,
    relevanceScore: result.relevanceScore,
    matchReasons: result.matchReasons,
  });
}

export function trackXRayOriginalOpen(
  filters: XRaySearchFilters,
  result: XRaySearchResult,
  position: number
): void {
  trackXRayEvent("original_open", {
    queryHash: buildXRayQueryHash(filters),
    mode: filters.mode,
    resultId: result.id,
    url: result.url,
    sourceId: result.sourceId,
    sourceLabel: result.sourceLabel,
    searchPage: result.searchPage,
    position,
    relevanceScore: result.relevanceScore,
    matchReasons: result.matchReasons,
  });
}
