import {
  XRAY_ANALYTICS_EVENT_TYPES,
  type XRayAnalyticsEvent,
  type XRayAnalyticsEventType,
  type XRayAnalyticsFilters,
  type XRayAnalyticsSummary,
} from "@/features/xray/types/xray.types";

function optionalString(value: unknown, maxLength: number): string | undefined {
  if (typeof value !== "string") {
    return undefined;
  }
  const trimmed = value.trim();
  return trimmed ? trimmed.slice(0, maxLength) : undefined;
}

function optionalNumber(value: unknown): number | undefined {
  return typeof value === "number" && Number.isFinite(value)
    ? value
    : undefined;
}

function stringArray(value: unknown, maxItems: number): string[] | undefined {
  if (!Array.isArray(value)) {
    return undefined;
  }
  return value
    .filter((item): item is string => typeof item === "string")
    .slice(0, maxItems)
    .map((item) => item.slice(0, XRAY_ANALYTICS_STRING_LIMITS.tag));
}

export const XRAY_ANALYTICS_STRING_LIMITS = {
  sessionId: 128,
  queryHash: 128,
  mode: 32,
  resultId: 512,
  url: 2048,
  sourceId: 64,
  sourceLabel: 128,
  tag: 120,
} as const;

function normalizeFilters(value: unknown): XRayAnalyticsFilters | undefined {
  if (!value || typeof value !== "object") {
    return undefined;
  }

  const input = value as Record<string, unknown>;
  const count = (raw: unknown): number => {
    const parsed = optionalNumber(raw);
    return parsed !== undefined && parsed >= 0 ? Math.floor(parsed) : 0;
  };

  return {
    name: optionalString(input.name, XRAY_ANALYTICS_STRING_LIMITS.tag) ?? "",
    locations: stringArray(input.locations, 20) ?? [],
    sources: stringArray(input.sources, 20) ?? [],
    mandatorySkillsCount: count(input.mandatorySkillsCount),
    excludeKeywordsCount: count(input.excludeKeywordsCount),
  };
}

export function normalizeXRayAnalyticsEvent(
  value: unknown
): XRayAnalyticsEvent | null {
  if (!value || typeof value !== "object") {
    return null;
  }

  const input = value as Record<string, unknown>;
  const type = input.type;
  if (
    typeof type !== "string" ||
    !(XRAY_ANALYTICS_EVENT_TYPES as readonly string[]).includes(type)
  ) {
    return null;
  }

  const matchReasons = stringArray(input.matchReasons, 20);

  return {
    ts: new Date().toISOString(),
    type: type as XRayAnalyticsEventType,
    sessionId: optionalString(
      input.sessionId,
      XRAY_ANALYTICS_STRING_LIMITS.sessionId
    ),
    queryHash: optionalString(
      input.queryHash,
      XRAY_ANALYTICS_STRING_LIMITS.queryHash
    ),
    mode: optionalString(input.mode, XRAY_ANALYTICS_STRING_LIMITS.mode),
    resultId: optionalString(
      input.resultId,
      XRAY_ANALYTICS_STRING_LIMITS.resultId
    ),
    url: optionalString(input.url, XRAY_ANALYTICS_STRING_LIMITS.url),
    sourceId: optionalString(
      input.sourceId,
      XRAY_ANALYTICS_STRING_LIMITS.sourceId
    ),
    sourceLabel: optionalString(
      input.sourceLabel,
      XRAY_ANALYTICS_STRING_LIMITS.sourceLabel
    ),
    searchPage: optionalNumber(input.searchPage),
    position: optionalNumber(input.position),
    relevanceScore: optionalNumber(input.relevanceScore),
    matchReasons,
    filters: normalizeFilters(input.filters),
    resultCount: optionalNumber(input.resultCount),
    durationMs: optionalNumber(input.durationMs),
  };
}

export function summarizeXRayAnalyticsEvents(
  events: readonly XRayAnalyticsEvent[]
): XRayAnalyticsSummary {
  const byType: Record<string, number> = {};
  const bySource: Record<
    string,
    { searches: number; opens: number; originalOpens: number }
  > = {};
  const queries = new Set<string>();
  let searches = 0;
  let resultOpens = 0;
  let originalOpens = 0;
  let totalResultsFound = 0;
  let searchesWithResultCount = 0;
  let totalDurationMs = 0;
  let searchesWithDuration = 0;
  let lastEventAt: string | null = null;

  function sourceStats(sourceId: string) {
    bySource[sourceId] ??= { searches: 0, opens: 0, originalOpens: 0 };
    return bySource[sourceId];
  }

  for (const event of events) {
    byType[event.type] = (byType[event.type] ?? 0) + 1;
    if (!lastEventAt || event.ts > lastEventAt) {
      lastEventAt = event.ts;
    }
    if (event.queryHash) {
      queries.add(event.queryHash);
    }

    if (event.type === "search") {
      searches += 1;
      // Search events carry the selected sources in filters, not in sourceId.
      const searchSources =
        event.filters?.sources?.length ? event.filters.sources : [event.sourceId ?? "unknown"];
      for (const sourceId of searchSources) {
        sourceStats(sourceId).searches += 1;
      }
      if (typeof event.resultCount === "number" && event.resultCount >= 0) {
        totalResultsFound += event.resultCount;
        searchesWithResultCount += 1;
      }
      if (typeof event.durationMs === "number" && event.durationMs >= 0) {
        totalDurationMs += event.durationMs;
        searchesWithDuration += 1;
      }
    }
    if (event.type === "result_open") {
      resultOpens += 1;
      sourceStats(event.sourceId ?? "unknown").opens += 1;
    }
    if (event.type === "original_open") {
      originalOpens += 1;
      sourceStats(event.sourceId ?? "unknown").originalOpens += 1;
    }
  }

  const topOpened = Object.entries(bySource)
    .map(([sourceId, values]) => ({ sourceId, ...values }))
    .sort(
      (left, right) =>
        right.opens + right.originalOpens - (left.opens + left.originalOpens) ||
        right.searches - left.searches
    )
    .slice(0, 10);

  return {
    total: events.length,
    byType,
    searches,
    resultOpens,
    originalOpens,
    uniqueQueries: queries.size,
    totalResultsFound,
    avgResultsPerSearch:
      searchesWithResultCount > 0
        ? Math.round((totalResultsFound / searchesWithResultCount) * 10) / 10
        : null,
    avgDurationMs:
      searchesWithDuration > 0
        ? Math.round(totalDurationMs / searchesWithDuration)
        : null,
    topOpened,
    lastEventAt,
  };
}
