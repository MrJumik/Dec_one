import type { Position } from "@/features/positions/types/position.types";

import {
  ANALYTICS_DIMENSIONS,
  ANALYTICS_FILTER_KEYS,
} from "@/features/analytics/constants/analytics-report-defaults";
import {
  listAnalyticsDimensions,
  listAnalyticsEvents,
  listCandidateAnalytics,
} from "@/features/analytics/services/analytics-event-db";
import type {
  AnalyticsDimension,
  AnalyticsDimensionKind,
  AnalyticsEvent,
  AnalyticsMetricResult,
  AnalyticsQuery,
  AnalyticsReadScope,
  CandidateAnalyticsSnapshot,
} from "@/features/analytics/types/analytics.types";
import type {
  AnalyticsLabeledOption,
  AnalyticsOptionsData,
  AnalyticsReportData,
  AnalyticsDimensionOption,
} from "@/features/analytics/types/report.types";
import { isIsoDateValue, normalizeAnalyticsBoundary } from "@/features/analytics/utils/analytics-date";
import { resolveCanonicalUserId } from "@/features/analytics/utils/analytics-identity";
import { computeAnalyticsReport } from "@/features/analytics/utils/compute-analytics";
import { resolveAnalyticsPeriod } from "@/features/analytics/utils/analytics-period";
import { listLocalEntities } from "@/lib/local-db/app-state-db";

const DIMENSION_KINDS: Record<AnalyticsDimensionKind, AnalyticsDimension> = {
  department: "department",
  source: "source",
  seniority: "seniority",
  rejection_reason: "reason",
};

type AnalyticsQueryInput = Record<string, string | null | undefined>;

function readValue(value: string | null | undefined): string | undefined {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

/**
 * Validates raw query parameters and fills missing period boundaries with the
 * current month. Date-only boundaries are expanded to full UTC days.
 */
export function normalizeAnalyticsQuery(
  input: AnalyticsQueryInput,
  now = new Date()
): AnalyticsQuery | null {
  const fallback = resolveAnalyticsPeriod({ preset: "month", now });
  const rawFrom = readValue(input.from);
  const rawTo = readValue(input.to);

  if (rawFrom && !isIsoDateValue(rawFrom)) return null;
  if (rawTo && !isIsoDateValue(rawTo)) return null;

  const from = rawFrom ? normalizeAnalyticsBoundary(rawFrom, "from") : fallback.from;
  const to = rawTo ? normalizeAnalyticsBoundary(rawTo, "to") : fallback.to;
  if (Date.parse(from) > Date.parse(to)) return null;

  const query: AnalyticsQuery = { from, to };
  for (const key of ANALYTICS_FILTER_KEYS) {
    const value = readValue(input[key]);
    if (value === undefined) continue;
    if (value.length > 128) return null;
    query[key] = value;
  }

  return query;
}

function humanize(value: string): string {
  return value
    .replace(/[_-]+/g, " ")
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .trim()
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function optionLabel(id: string, labelKey?: string): string {
  const key = labelKey?.split(".").pop() ?? id;
  return humanize(key) || id;
}

function addOption(target: Map<string, string>, id: string | null, label: string): void {
  if (!id) return;
  const existing = target.get(id);
  if (!existing || existing === id) target.set(id, label || id);
}

function addDimension(
  target: Map<string, AnalyticsDimensionOption>,
  option: AnalyticsDimensionOption
): void {
  if (!option.id) return;
  const key = `${option.kind}:${option.id}`;
  const existing = target.get(key);
  if (!existing) {
    target.set(key, option);
    return;
  }

  target.set(key, {
    ...existing,
    ...option,
    label: option.label ?? existing.label,
    labelKey: existing.labelKey ?? option.labelKey,
    sortOrder: existing.sortOrder ?? option.sortOrder,
  });
}

function sortedDimensions(
  target: Map<string, AnalyticsDimensionOption>
): AnalyticsDimensionOption[] {
  return [...target.values()].sort((left, right) => {
    const kindOrder =
      ANALYTICS_DIMENSIONS.indexOf(left.kind) - ANALYTICS_DIMENSIONS.indexOf(right.kind);
    if (kindOrder !== 0) return kindOrder;

    const sortOrder = (left.sortOrder ?? 0) - (right.sortOrder ?? 0);
    if (sortOrder !== 0) return sortOrder;

    return (
      (left.label ?? left.id).localeCompare(right.label ?? right.id, "uk") ||
      left.id.localeCompare(right.id)
    );
  });
}

function toSortedOptions(target: Map<string, string>): AnalyticsLabeledOption[] {
  return [...target.entries()]
    .map(([id, label]) => ({ id, label }))
    .sort(
      (left, right) =>
        left.label.localeCompare(right.label, "uk") || left.id.localeCompare(right.id)
    );
}

function canViewRecruiters(scope?: AnalyticsReadScope): boolean {
  return scope?.canViewRecruiterAnalytics !== false;
}

function canViewDepartments(scope?: AnalyticsReadScope): boolean {
  return scope?.canViewDepartmentAnalytics !== false;
}

function isBaseAccessible(base: string | null | undefined, scope?: AnalyticsReadScope): boolean {
  const allowed = scope?.accessibleBaseIds;
  if (!allowed) return true;
  return typeof base === "string" && base.length > 0 && allowed.includes(base);
}

function isPositionAccessible(position: Position, scope?: AnalyticsReadScope): boolean {
  const allowed = scope?.accessibleBaseIds;
  if (!allowed) return true;
  return (position.baseIds ?? []).some((baseId) => allowed.includes(baseId));
}

async function loadAnalyticsCatalogs(scope?: AnalyticsReadScope) {
  const [departments, sources, seniorities] = await Promise.all([
    canViewDepartments(scope) ? listAnalyticsDimensions("department") : Promise.resolve([]),
    listAnalyticsDimensions("source"),
    listAnalyticsDimensions("seniority"),
  ]);

  return { departments, sources, seniorities };
}

function eventBase(
  event: AnalyticsEvent,
  vacancyBases: ReadonlyMap<string, string>
): string | null {
  return (
    event.subject_snapshot?.base ??
    event.toBase ??
    event.fromBase ??
    vacancyBases.get(event.vacancyId ?? "") ??
    null
  );
}

function eventRecruiterId(
  event: AnalyticsEvent,
  aliases?: ReadonlyMap<string, string>
): string | null {
  return resolveCanonicalUserId(
    event.subject_snapshot?.recruiterId ??
      event.toOwnerUserId ??
      event.effectiveUserId ??
      event.actorUserId,
    aliases
  );
}

function canonicalizeEvent(
  event: AnalyticsEvent,
  aliases?: ReadonlyMap<string, string>
): AnalyticsEvent {
  return {
    ...event,
    actorUserId: resolveCanonicalUserId(event.actorUserId, aliases),
    effectiveUserId: resolveCanonicalUserId(event.effectiveUserId, aliases),
    fromOwnerUserId: resolveCanonicalUserId(event.fromOwnerUserId, aliases),
    toOwnerUserId: resolveCanonicalUserId(event.toOwnerUserId, aliases),
    subject_snapshot: event.subject_snapshot
      ? {
          ...event.subject_snapshot,
          recruiterId: resolveCanonicalUserId(event.subject_snapshot.recruiterId, aliases),
        }
      : event.subject_snapshot,
  };
}

function canonicalizeCandidate(
  candidate: CandidateAnalyticsSnapshot,
  aliases?: ReadonlyMap<string, string>
): CandidateAnalyticsSnapshot {
  return {
    ...candidate,
    ownerUserId: resolveCanonicalUserId(candidate.ownerUserId, aliases),
  };
}

function recruiterLabel(
  id: string,
  scope: AnalyticsReadScope | undefined,
  fallback?: string | null
): string {
  return scope?.userLabels?.get(id) ?? fallback ?? humanize(id);
}

interface ScopedResources {
  candidates: CandidateAnalyticsSnapshot[];
  events: AnalyticsEvent[];
  openingEvents: AnalyticsEvent[];
  localPositions: Position[];
  vacancyBases: Map<string, string>;
}

async function loadScopedResources(
  scope: AnalyticsReadScope | undefined,
  period?: { from: string; to: string },
  includeLocalPositions = false
): Promise<ScopedResources> {
  const needsLocalPositions = includeLocalPositions || Boolean(scope?.accessibleBaseIds);
  const [candidates, events, openingEvents, localPositions] = await Promise.all([
    listCandidateAnalytics(),
    period ? listAnalyticsEvents(period) : listAnalyticsEvents(),
    period
      ? listAnalyticsEvents({ eventTypes: ["position_opened"] })
      : Promise.resolve([] as AnalyticsEvent[]),
    needsLocalPositions ? listLocalEntities<Position>("positions") : Promise.resolve([] as Position[]),
  ]);

  const allowedLocalPositions = localPositions.filter((position) =>
    isPositionAccessible(position, scope)
  );
  const vacancyBases = new Map(
    allowedLocalPositions.flatMap((position) =>
      (position.baseIds ?? []).flatMap((baseId) =>
        position.id ? [[position.id, baseId] as const] : []
      )
    )
  );
  const principalId = resolveCanonicalUserId(scope?.principalUserId, scope?.aliases);
  const recruiterRestricted = !canViewRecruiters(scope) && Boolean(principalId);

  const filteredCandidates = candidates
    .map((candidate) => canonicalizeCandidate(candidate, scope?.aliases))
    .filter((candidate) => {
      if (!isBaseAccessible(candidate.base, scope)) return false;
      if (recruiterRestricted && candidate.ownerUserId !== principalId) return false;
      return true;
    });

  const filterEvents = (items: readonly AnalyticsEvent[]): AnalyticsEvent[] =>
    items
      .map((event) => canonicalizeEvent(event, scope?.aliases))
      .filter((event) => {
        if (!isBaseAccessible(eventBase(event, vacancyBases), scope)) return false;
        if (recruiterRestricted && eventRecruiterId(event, scope?.aliases) !== principalId) {
          return false;
        }
        return true;
      });
  const filteredEvents = filterEvents(events);
  const filteredOpeningEvents = filterEvents(openingEvents);

  return {
    candidates: filteredCandidates,
    events: filteredEvents,
    openingEvents: filteredOpeningEvents,
    localPositions: allowedLocalPositions,
    vacancyBases,
  };
}

function restrictQuery(query: AnalyticsQuery, scope?: AnalyticsReadScope): AnalyticsQuery {
  const next = { ...query };
  if (!scope) return next;

  if (scope.aliases && next.recruiterId) {
    next.recruiterId =
      resolveCanonicalUserId(next.recruiterId, scope.aliases) ?? next.recruiterId;
  }
  if (!canViewRecruiters(scope) && scope.principalUserId) {
    next.recruiterId = scope.principalUserId;
  }
  if (!canViewDepartments(scope)) {
    delete next.departmentId;
  }
  return next;
}

function visibleMetrics(
  metrics: readonly AnalyticsMetricResult[],
  scope?: AnalyticsReadScope
): AnalyticsMetricResult[] {
  if (canViewRecruiters(scope) && canViewDepartments(scope)) return [...metrics];
  return metrics.map((metric) => ({
    ...metric,
    breakdown: metric.breakdown.filter(
      (entry) =>
        (canViewRecruiters(scope) || entry.dimension !== "recruiter") &&
        (canViewDepartments(scope) || entry.dimension !== "department")
    ),
  }));
}

/** Filters are applied by `scopedEvents`, so every metric sees the same scope. */
export async function getAnalyticsReport(
  query: AnalyticsQuery,
  metricIds?: readonly string[],
  scope?: AnalyticsReadScope
): Promise<AnalyticsReportData> {
  const effectiveQuery = restrictQuery(query, scope);
  if (scope?.accessibleBaseIds && query.base && !scope.accessibleBaseIds.includes(query.base)) {
    return { metrics: [], dimensions: [], query: effectiveQuery };
  }

  const resources = await loadScopedResources(scope, {
    from: query.from,
    to: query.to,
  });
  const { candidates, events, openingEvents } = resources;

  const metrics = visibleMetrics(
    computeAnalyticsReport({ candidates, events, openingEvents }, effectiveQuery, metricIds),
    scope
  );

  const {
    departments: departmentCatalogData,
    sources: sourceCatalog,
    seniorities: seniorityCatalog,
  } = await loadAnalyticsCatalogs(scope);

  const dimensionMap = new Map<string, AnalyticsDimensionOption>();
  for (const [kind, catalog] of [
    ["department", departmentCatalogData],
    ["source", sourceCatalog],
    ["seniority", seniorityCatalog],
  ] as const) {
    for (const entry of catalog) {
      addDimension(dimensionMap, {
        kind: DIMENSION_KINDS[kind],
        id: entry.id,
        labelKey: entry.labelKey,
        label: optionLabel(entry.id, entry.labelKey),
        sortOrder: entry.sortOrder,
      });
    }
  }

  for (const candidate of candidates) {
    if (canViewRecruiters(scope) && candidate.ownerUserId) {
      addDimension(dimensionMap, {
        kind: "recruiter",
        id: candidate.ownerUserId,
        label: recruiterLabel(candidate.ownerUserId, scope, candidate.ownerUserId),
      });
    }
    addDimension(dimensionMap, { kind: "vacancy", id: candidate.vacancyId ?? "" });
    if (isBaseAccessible(candidate.base, scope)) {
      addDimension(dimensionMap, { kind: "base", id: candidate.base });
    }
  }

  for (const event of events) {
    const recruiterId = eventRecruiterId(event, scope?.aliases);
    if (canViewRecruiters(scope) && recruiterId) {
      addDimension(dimensionMap, {
        kind: "recruiter",
        id: recruiterId,
        label: recruiterLabel(
          recruiterId,
          scope,
          event.subject_snapshot?.recruiterName ?? event.actorName
        ),
      });
    }
    addDimension(dimensionMap, { kind: "vacancy", id: event.vacancyId ?? "" });
    const base = eventBase(event, resources.vacancyBases);
    if (base && isBaseAccessible(base, scope)) {
      addDimension(dimensionMap, { kind: "base", id: base });
    }
  }

  for (const metric of metrics) {
    for (const entry of metric.breakdown) {
      addDimension(dimensionMap, { kind: entry.dimension, id: entry.key });
    }
  }

  for (const option of dimensionMap.values()) {
    if (!option.label) {
      option.label = humanize(option.id);
    }
  }

  const dimensions = sortedDimensions(dimensionMap).filter(
    (option) =>
      (canViewRecruiters(scope) || option.kind !== "recruiter") &&
      (canViewDepartments(scope) || option.kind !== "department")
  );

  return { metrics, dimensions, query: effectiveQuery };
}

/** Filter choices combine managed catalogs with ids observed in live analytics data. */
export async function listAnalyticsOptions(
  scope?: AnalyticsReadScope
): Promise<AnalyticsOptionsData> {
  const resources = await loadScopedResources(scope, undefined, true);
  const {
    departments: departmentCatalogData,
    sources: sourceCatalog,
    seniorities: seniorityCatalog,
  } = await loadAnalyticsCatalogs(scope);

  const departments = new Map<string, string>();
  const sources = new Map<string, string>();
  const seniorities = new Map<string, string>();

  for (const [target, catalog] of [
    [departments, departmentCatalogData],
    [sources, sourceCatalog],
    [seniorities, seniorityCatalog],
  ] as const) {
    for (const entry of catalog) {
      addOption(target, entry.id, optionLabel(entry.id, entry.labelKey));
    }
  }

  const recruiters = new Map<string, string>();
  const vacancies = new Map<string, string>();
  const vacancyNames = new Map(
    resources.localPositions.map((position) => [position.id, position.name] as const)
  );

  for (const candidate of resources.candidates) {
    const recruiterId = candidate.ownerUserId;
    if (recruiterId && canViewRecruiters(scope)) {
      addOption(recruiters, recruiterId, recruiterLabel(recruiterId, scope, recruiterId));
    }
    addOption(vacancies, candidate.vacancyId, candidate.vacancyId ?? "");
    addOption(departments, candidate.departmentId, candidate.departmentId ?? "");
    addOption(sources, candidate.sourceId, candidate.sourceId ?? "");
    addOption(seniorities, candidate.seniorityId, candidate.seniorityId ?? "");
  }

  for (const event of resources.events) {
    const recruiterId = eventRecruiterId(event, scope?.aliases);
    if (recruiterId && canViewRecruiters(scope)) {
      addOption(
        recruiters,
        recruiterId,
        recruiterLabel(recruiterId, scope, event.subject_snapshot?.recruiterName ?? event.actorName)
      );
    }
    addOption(vacancies, event.vacancyId, event.vacancyId ?? "");
    addOption(departments, event.departmentId, event.departmentId ?? "");
    addOption(sources, event.sourceId, event.sourceId ?? "");
    addOption(seniorities, event.seniorityId, event.seniorityId ?? "");
  }

  for (const [id, name] of vacancyNames) {
    addOption(vacancies, id, name);
  }

  return {
    recruiters: toSortedOptions(recruiters),
    departments: toSortedOptions(departments),
    vacancies: toSortedOptions(vacancies),
    sources: toSortedOptions(sources),
    seniorities: toSortedOptions(seniorities),
  };
}
