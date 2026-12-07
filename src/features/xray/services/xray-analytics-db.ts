import {
  summarizeXRayAnalyticsEvents,
} from "@/features/xray/utils/analytics-event";
import {
  XRAY_ANALYTICS_EVENT_TYPES,
  type XRayAnalyticsEvent,
  type XRayAnalyticsEventType,
  type XRayAnalyticsFilters,
  type XRayAnalyticsSummary,
} from "@/features/xray/types/xray.types";
import { getPostgresPool } from "@/lib/local-db/postgres";

interface XRayAnalyticsRow {
  occurred_at: string;
  event_type: string;
  session_id: string | null;
  query_hash: string | null;
  mode: string | null;
  result_id: string | null;
  url: string | null;
  source_id: string | null;
  source_label: string | null;
  search_page: number | null;
  position: number | null;
  relevance_score: number | null;
  match_reasons: string | unknown;
  filters: XRayAnalyticsFilters | null;
  result_count: number | null;
  duration_ms: number | null;
}

function nullableNumber(value: number | null | undefined): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function parseMatchReasons(value: XRayAnalyticsRow["match_reasons"]): string[] {
  if (Array.isArray(value)) {
    return value.filter((item): item is string => typeof item === "string");
  }
  if (typeof value !== "string") {
    return [];
  }
  try {
    const parsed: unknown = JSON.parse(value);
    return Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === "string")
      : [];
  } catch {
    return [];
  }
}

function rowToEvent(row: XRayAnalyticsRow): XRayAnalyticsEvent | null {
  if (
    !(XRAY_ANALYTICS_EVENT_TYPES as readonly string[]).includes(row.event_type)
  ) {
    return null;
  }

  return {
    ts: row.occurred_at,
    type: row.event_type as XRayAnalyticsEventType,
    sessionId: row.session_id ?? undefined,
    queryHash: row.query_hash ?? undefined,
    mode: row.mode ?? undefined,
    resultId: row.result_id ?? undefined,
    url: row.url ?? undefined,
    sourceId: row.source_id ?? undefined,
    sourceLabel: row.source_label ?? undefined,
    searchPage: row.search_page ?? undefined,
    position: row.position ?? undefined,
    relevanceScore: row.relevance_score ?? undefined,
    matchReasons: parseMatchReasons(row.match_reasons),
    filters: row.filters ?? undefined,
    resultCount: row.result_count ?? undefined,
    durationMs: row.duration_ms ?? undefined,
  };
}

export async function appendXRayAnalyticsEvent(
  userId: string,
  event: XRayAnalyticsEvent
): Promise<void> {
  await getPostgresPool().query(
    `INSERT INTO xray_search_events (
       user_id, occurred_at, event_type, session_id, query_hash, mode,
       result_id, url, source_id, source_label, search_page, position,
       relevance_score, match_reasons, filters, result_count, duration_ms
     ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17)`,
    [
      userId,
      event.ts,
      event.type,
      event.sessionId ?? null,
      event.queryHash ?? null,
      event.mode ?? null,
      event.resultId ?? null,
      event.url ?? null,
      event.sourceId ?? null,
      event.sourceLabel ?? null,
      nullableNumber(event.searchPage),
      nullableNumber(event.position),
      nullableNumber(event.relevanceScore),
      JSON.stringify(event.matchReasons ?? []),
      JSON.stringify(event.filters ?? {}),
      nullableNumber(event.resultCount),
      nullableNumber(event.durationMs),
    ]
  );
}

export interface XRayAnalyticsReadOptions {
  from?: string;
  to?: string;
  limit?: number;
}

export async function readXRayAnalyticsSummary(
  userId: string,
  options: XRayAnalyticsReadOptions = {}
): Promise<XRayAnalyticsSummary> {
  const conditions = ["user_id = $1"];
  const values: Array<string | number> = [userId];

  if (options.from) {
    values.push(options.from);
    conditions.push(`occurred_at >= $${values.length}`);
  }
  if (options.to) {
    values.push(options.to);
    conditions.push(`occurred_at <= $${values.length}`);
  }

  values.push(Math.max(1, Math.min(options.limit ?? 5_000, 5_000)));

  const result = await getPostgresPool().query<XRayAnalyticsRow>(
    `SELECT occurred_at, event_type, session_id, query_hash, mode,
            result_id, url, source_id, source_label, search_page, position,
            relevance_score, match_reasons, filters, result_count, duration_ms
       FROM xray_search_events
      WHERE ${conditions.join(" AND ")}
      ORDER BY occurred_at DESC
      LIMIT $${values.length}`,
    values
  );

  const events = result.rows
    .map(rowToEvent)
    .filter((event): event is XRayAnalyticsEvent => Boolean(event));

  return summarizeXRayAnalyticsEvents(events);
}
