import type {
  AnalyticsDataset,
  AnalyticsDimension,
  AnalyticsEvent,
  AnalyticsMetricContext,
  AnalyticsMetricDefinition,
  AnalyticsMetricResult,
  AnalyticsQuery,
  CandidateAnalyticsSnapshot,
} from "@/features/analytics/types/analytics.types";
import { isOccurredInPeriod } from "@/features/analytics/utils/analytics-period";
import { nullableString as nullable } from "@/features/analytics/utils/analytics-values";

type BreakdownInput = Record<string, number>;

interface DurationAccumulator {
  sum: number;
  count: number;
}

function candidateMap(dataset: AnalyticsDataset): Map<string, CandidateAnalyticsSnapshot> {
  return new Map(dataset.candidates.map((candidate) => [candidate.candidateId, candidate]));
}

function eventDimension(
  event: AnalyticsEvent,
  snapshot: CandidateAnalyticsSnapshot | undefined,
  dimension: AnalyticsDimension
): string | null {
  const subject = event.subject_snapshot;

  switch (dimension) {
    case "recruiter":
      return (
        nullable(subject?.recruiterId) ??
        nullable(event.toOwnerUserId) ??
        nullable(event.effectiveUserId ?? event.actorUserId) ??
        snapshot?.ownerUserId ??
        null
      );
    case "department":
      return (
        nullable(subject?.departmentId) ??
        nullable(event.departmentId) ??
        snapshot?.departmentId ??
        null
      );
    case "vacancy":
      return (
        nullable(subject?.vacancyId) ?? nullable(event.vacancyId) ?? snapshot?.vacancyId ?? null
      );
    case "source":
      return nullable(subject?.sourceId) ?? nullable(event.sourceId) ?? snapshot?.sourceId ?? null;
    case "seniority":
      return (
        nullable(subject?.seniorityId) ??
        nullable(event.seniorityId) ??
        snapshot?.seniorityId ??
        null
      );
    case "base":
      return (
        nullable(subject?.base) ??
        nullable(event.fromBase ?? event.toBase) ??
        snapshot?.base ??
        null
      );
    case "stage":
      return nullable(subject?.stage) ?? nullable(event.toStage) ?? snapshot?.stage ?? null;
    case "reason":
      return (
        nullable(subject?.rejectionReasonId) ??
        nullable(event.rejectionReasonId) ??
        snapshot?.rejectionReasonId ??
        null
      );
  }
}

function scopedEvents(
  dataset: AnalyticsDataset,
  query: AnalyticsQuery
): AnalyticsEvent[] {
  const snapshots = candidateMap(dataset);

  return dataset.events.filter((event) => {
    if (!isOccurredInPeriod(event.occurredAt, query)) return false;

    const snapshot = snapshots.get(event.entityId);
    const matches = (
      dimension: AnalyticsDimension,
      expected: string | undefined
    ): boolean => !expected || eventDimension(event, snapshot, dimension) === expected;

    return (
      matches("recruiter", query.recruiterId) &&
      matches("department", query.departmentId) &&
      matches("vacancy", query.vacancyId) &&
      matches("source", query.sourceId) &&
      matches("seniority", query.seniorityId) &&
      matches("base", query.base)
    );
  });
}

/**
 * Event filtering and lookups are prepared once per report, then shared by all
 * metrics. Without this, each metric rescans the whole event stream and two
 * metrics rebuild a per-candidate index with nested filters (O(n²)).
 */
function createMetricContext(
  dataset: AnalyticsDataset,
  query: AnalyticsQuery
): AnalyticsMetricContext {
  const events = scopedEvents(dataset, query);
  const snapshots = candidateMap(dataset);
  const eventsByCandidate = new Map<string, AnalyticsEvent[]>();
  const firstContactByCandidate = new Map<string, string>();
  const openings = new Map<string, string>();

  for (const event of events) {
    const candidateEvents = eventsByCandidate.get(event.entityId) ?? [];
    candidateEvents.push(event);
    eventsByCandidate.set(event.entityId, candidateEvents);

    if (event.eventType === "first_contact") {
      const current = firstContactByCandidate.get(event.entityId);
      if (!current || event.occurredAt < current) {
        firstContactByCandidate.set(event.entityId, event.occurredAt);
      }
    }
  }

  // Time to Fill intentionally uses all-time openings, even when the report
  // period starts after the vacancy was opened.
  for (const event of [...(dataset.openingEvents ?? []), ...dataset.events]) {
    if (event.eventType !== "position_opened") continue;
    const current = openings.get(event.entityId);
    if (!current || event.occurredAt < current) {
      openings.set(event.entityId, event.occurredAt);
    }
  }

  return {
    dataset,
    query,
    events,
    snapshots,
    eventsByCandidate,
    firstContactByCandidate,
    openings,
  };
}

function toBreakdown(
  counts: BreakdownInput,
  dimension: AnalyticsDimension
): AnalyticsMetricResult["breakdown"] {
  return Object.entries(counts)
    .filter(([key]) => key.length > 0)
    .sort((left, right) => right[1] - left[1] || left[0].localeCompare(right[0]))
    .map(([key, value]) => ({ dimension, key, value }));
}

function countBy(
  context: AnalyticsMetricContext,
  dimension: AnalyticsDimension,
  events: readonly AnalyticsEvent[] = context.events
): BreakdownInput {
  const counts: BreakdownInput = {};

  for (const event of events) {
    const key = eventDimension(event, context.snapshots.get(event.entityId), dimension);
    if (!key) continue;
    counts[key] = (counts[key] ?? 0) + 1;
  }

  return counts;
}

function distinctCandidates(events: readonly AnalyticsEvent[]): Set<string> {
  const ids = new Set<string>();
  for (const event of events) {
    if (event.entityKind === "candidate") ids.add(event.entityId);
  }
  return ids;
}

function daysBetween(from: string, to: string): number | null {
  const start = Date.parse(from);
  const end = Date.parse(to);
  if (!Number.isFinite(start) || !Number.isFinite(end) || end < start) return null;
  return Math.round(((end - start) / 86_400_000) * 10) / 10;
}

function average(values: readonly number[]): number {
  if (values.length === 0) return 0;
  return Math.round((values.reduce((sum, value) => sum + value, 0) / values.length) * 10) / 10;
}

function buildResult(
  metricId: string,
  value: number,
  unit: AnalyticsMetricResult["unit"],
  breakdown: AnalyticsMetricResult["breakdown"]
): AnalyticsMetricResult {
  return { metricId, value, unit, breakdown };
}

const hiredEventTypes: readonly AnalyticsEvent["eventType"][] = [
  "offer_accepted",
  "candidate_hired",
];
const processingEventTypes: readonly AnalyticsEvent["eventType"][] = [
  "first_contact",
  "stage_changed",
];

function hiredEvents(events: readonly AnalyticsEvent[]): AnalyticsEvent[] {
  const byCandidate = new Map<string, AnalyticsEvent>();
  for (const event of events) {
    if (!hiredEventTypes.includes(event.eventType)) continue;
    const existing = byCandidate.get(event.entityId);
    if (!existing || event.occurredAt < existing.occurredAt) {
      byCandidate.set(event.entityId, event);
    }
  }
  return [...byCandidate.values()];
}

function defineMetric(
  id: string,
  labelKey: string,
  group: AnalyticsMetricDefinition["group"],
  valueType: AnalyticsMetricDefinition["valueType"],
  dimensions: readonly AnalyticsDimension[],
  requiredEventTypes: readonly AnalyticsEvent["eventType"][],
  calculate: AnalyticsMetricDefinition["calculate"]
): AnalyticsMetricDefinition {
  return { id, labelKey, group, valueType, dimensions, requiredEventTypes, calculate };
}

export const ANALYTICS_METRIC_DEFINITIONS: readonly AnalyticsMetricDefinition[] = [
  defineMetric(
    "hired_candidates",
    "analytics.metrics.hiredCandidates",
    "recruiters",
    "count",
    ["recruiter", "department", "vacancy", "source", "seniority"],
    hiredEventTypes,
    (context) => {
      const events = hiredEvents(context.events);
      return buildResult(
        "hired_candidates",
        events.length,
        "count",
        toBreakdown(countBy(context, "recruiter", events), "recruiter")
      );
    }
  ),
  defineMetric(
    "processed_candidates",
    "analytics.metrics.processedCandidates",
    "recruiters",
    "count",
    ["recruiter", "department", "vacancy", "source", "seniority"],
    processingEventTypes,
    (context) => {
      const events = context.events.filter((event) =>
        processingEventTypes.includes(event.eventType)
      );
      return buildResult(
        "processed_candidates",
        distinctCandidates(events).size,
        "count",
        toBreakdown(countBy(context, "recruiter", events), "recruiter")
      );
    }
  ),
  defineMetric(
    "stage_conversions",
    "analytics.metrics.stageConversions",
    "recruiters",
    "count",
    ["stage", "department", "vacancy"],
    ["stage_changed"],
    (context) => {
      const events = context.events.filter((event) => event.eventType === "stage_changed");
      const counts: BreakdownInput = {};
      for (const event of events) {
        const key = `${event.fromStage ?? "unknown"}->${event.toStage ?? "unknown"}`;
        counts[key] = (counts[key] ?? 0) + 1;
      }
      return buildResult("stage_conversions", events.length, "count", toBreakdown(counts, "stage"));
    }
  ),
  defineMetric(
    "hires_by_department",
    "analytics.metrics.hiresByDepartment",
    "departments",
    "count",
    ["department", "recruiter", "vacancy"],
    hiredEventTypes,
    (context) => {
      const events = hiredEvents(context.events);
      return buildResult(
        "hires_by_department",
        events.length,
        "count",
        toBreakdown(countBy(context, "department", events), "department")
      );
    }
  ),
  defineMetric(
    "candidates_by_department",
    "analytics.metrics.candidatesByDepartment",
    "departments",
    "count",
    ["department", "recruiter", "source", "seniority"],
    ["candidate_created", "first_contact", "stage_changed"],
    (context) => {
      const candidates = distinctCandidates(context.events);
      const counts: BreakdownInput = {};

      for (const candidateId of candidates) {
        const candidateEvents = context.eventsByCandidate.get(candidateId) ?? [];
        const latest = candidateEvents[candidateEvents.length - 1];
        const key = latest
          ? eventDimension(latest, context.snapshots.get(candidateId), "department") ?? "unknown"
          : "unknown";
        counts[key] = (counts[key] ?? 0) + 1;
      }

      return buildResult(
        "candidates_by_department",
        candidates.size,
        "count",
        toBreakdown(counts, "department")
      );
    }
  ),
  defineMetric(
    "time_to_hire",
    "analytics.metrics.timeToHire",
    "speed",
    "days",
    ["recruiter", "department", "vacancy", "source", "seniority"],
    ["first_contact", "offer_accepted"],
    (context) => {
      const values: number[] = [];
      const byDimension: Record<AnalyticsDimension, Record<string, DurationAccumulator>> = {
        recruiter: {},
        department: {},
        vacancy: {},
        source: {},
        seniority: {},
        base: {},
        stage: {},
        reason: {},
      };

      for (const event of context.events) {
        if (event.eventType !== "offer_accepted") continue;
        const snapshot = context.snapshots.get(event.entityId);
        const firstContact =
          context.firstContactByCandidate.get(event.entityId) ??
          nullable(snapshot?.firstContactAt) ??
          null;
        if (!firstContact) continue;

        const duration = daysBetween(firstContact, event.occurredAt);
        if (duration === null) continue;
        values.push(duration);

        for (const dimension of ["recruiter", "department", "vacancy", "source", "seniority"] as const) {
          const key = eventDimension(event, snapshot, dimension);
          if (!key) continue;
          const bucket = byDimension[dimension];
          const current = bucket[key] ?? { sum: 0, count: 0 };
          bucket[key] = { sum: current.sum + duration, count: current.count + 1 };
        }
      }

      const breakdown: AnalyticsMetricResult["breakdown"] = [];
      for (const dimension of ["recruiter", "department", "vacancy", "source", "seniority"] as const) {
        for (const [key, raw] of Object.entries(byDimension[dimension])) {
          breakdown.push({
            dimension,
            key,
            value: Math.round((raw.sum / Math.max(1, raw.count)) * 10) / 10,
          });
        }
      }

      return buildResult("time_to_hire", average(values), "days", breakdown);
    }
  ),
  defineMetric(
    "time_to_fill",
    "analytics.metrics.timeToFill",
    "speed",
    "days",
    ["department", "vacancy"],
    ["position_opened", "offer_accepted"],
    (context) => {
      const values: number[] = [];
      for (const event of context.events) {
        if (event.eventType !== "offer_accepted") continue;
        const openedAt = context.openings.get(event.vacancyId ?? "");
        if (!openedAt) continue;
        const duration = daysBetween(openedAt, event.occurredAt);
        if (duration !== null) values.push(duration);
      }

      return buildResult("time_to_fill", average(values), "days", []);
    }
  ),
  defineMetric(
    "seniority_distribution",
    "analytics.metrics.seniorityDistribution",
    "seniority",
    "count",
    ["seniority", "recruiter", "department"],
    ["candidate_created", "seniority_changed"],
    (context) => {
      const counts = countBy(context, "seniority");
      const total = Object.values(counts).reduce((sum, value) => sum + value, 0);
      return buildResult("seniority_distribution", total, "count", toBreakdown(counts, "seniority"));
    }
  ),
  defineMetric(
    "seniority_hires",
    "analytics.metrics.seniorityHires",
    "seniority",
    "count",
    ["seniority", "recruiter", "department"],
    hiredEventTypes,
    (context) => {
      const events = hiredEvents(context.events);
      return buildResult(
        "seniority_hires",
        events.length,
        "count",
        toBreakdown(countBy(context, "seniority", events), "seniority")
      );
    }
  ),
  defineMetric(
    "source_candidates",
    "analytics.metrics.sourceCandidates",
    "sources",
    "count",
    ["source", "department", "recruiter"],
    ["candidate_created", "source_changed"],
    (context) => {
      const counts = countBy(context, "source");
      const total = Object.values(counts).reduce((sum, value) => sum + value, 0);
      return buildResult("source_candidates", total, "count", toBreakdown(counts, "source"));
    }
  ),
  defineMetric(
    "source_hires",
    "analytics.metrics.sourceHires",
    "sources",
    "count",
    ["source", "department", "recruiter"],
    hiredEventTypes,
    (context) => {
      const events = hiredEvents(context.events);
      return buildResult(
        "source_hires",
        events.length,
        "count",
        toBreakdown(countBy(context, "source", events), "source")
      );
    }
  ),
  defineMetric(
    "source_conversion",
    "analytics.metrics.sourceConversion",
    "sources",
    "percent",
    ["source", "department", "recruiter"],
    ["candidate_created", "offer_accepted"],
    (context) => {
      const candidates = countBy(
        context,
        "source",
        context.events.filter((event) => event.eventType === "candidate_created")
      );
      const hires = countBy(context, "source", hiredEvents(context.events));
      const breakdown = Object.entries(candidates)
        .map(([key, total]) => ({
          dimension: "source" as const,
          key,
          value: total > 0 ? Math.round(((hires[key] ?? 0) / total) * 1000) / 10 : 0,
        }))
        .sort((left, right) => right.value - left.value || left.key.localeCompare(right.key));
      const totalCandidates = Object.values(candidates).reduce((sum, value) => sum + value, 0);
      const totalHires = Object.values(hires).reduce((sum, value) => sum + value, 0);

      return buildResult(
        "source_conversion",
        totalCandidates > 0 ? Math.round((totalHires / totalCandidates) * 1000) / 10 : 0,
        "percent",
        breakdown
      );
    }
  ),
  defineMetric(
    "rejections",
    "analytics.metrics.rejections",
    "rejections",
    "count",
    ["reason", "recruiter", "department", "vacancy"],
    ["rejected"],
    (context) => {
      const events = context.events.filter((event) => event.eventType === "rejected");
      return buildResult(
        "rejections",
        events.length,
        "count",
        toBreakdown(countBy(context, "reason", events), "reason")
      );
    }
  ),
];

const METRICS_BY_ID = new Map(
  ANALYTICS_METRIC_DEFINITIONS.map((definition) => [definition.id, definition])
);

export function computeAnalyticsMetric(
  metricId: string,
  dataset: AnalyticsDataset,
  query: AnalyticsQuery
): AnalyticsMetricResult | null {
  const definition = METRICS_BY_ID.get(metricId);
  return definition ? definition.calculate(createMetricContext(dataset, query)) : null;
}

export function computeAnalyticsReport(
  dataset: AnalyticsDataset,
  query: AnalyticsQuery,
  metricIds: readonly string[] = ANALYTICS_METRIC_DEFINITIONS.map((metric) => metric.id)
): AnalyticsMetricResult[] {
  const context = createMetricContext(dataset, query);
  return metricIds
    .map((metricId) => METRICS_BY_ID.get(metricId)?.calculate(context))
    .filter((result): result is AnalyticsMetricResult => result !== undefined);
}
