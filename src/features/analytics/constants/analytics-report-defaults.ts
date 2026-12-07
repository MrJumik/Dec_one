import type { AnalyticsDimension } from "@/features/analytics/types/analytics.types";
import type {
  AnalyticsFilterState,
  AnalyticsTemplateConfig,
  AnalyticsViewMode,
} from "@/features/analytics/types/report.types";
import type { AnalyticsPeriodPreset } from "@/features/analytics/utils/analytics-period";

export const ANALYTICS_DIMENSIONS: readonly AnalyticsDimension[] = [
  "recruiter",
  "department",
  "vacancy",
  "source",
  "seniority",
  "base",
  "stage",
  "reason",
];

/** Single source of truth for filter keys used by the UI, API and services. */
export const ANALYTICS_FILTER_KEYS = [
  "recruiterId",
  "departmentId",
  "vacancyId",
  "sourceId",
  "seniorityId",
  "base",
] as const;

export type AnalyticsFilterKey = (typeof ANALYTICS_FILTER_KEYS)[number];

export const ANALYTICS_PERIOD_PRESETS: readonly AnalyticsPeriodPreset[] = [
  "day",
  "range",
  "month",
  "months",
  "quarter",
  "year",
  "custom",
];

export const ANALYTICS_CHART_TYPES = ["bar", "pie", "line"] as const;

export const DEFAULT_ANALYTICS_FILTERS: AnalyticsFilterState = {
  preset: "month",
  date: "",
  from: "",
  to: "",
  monthCount: 3,
  recruiterId: "all",
  departmentId: "all",
  vacancyId: "all",
  sourceId: "all",
  seniorityId: "all",
  base: "all",
};

export const DEFAULT_ANALYTICS_TEMPLATE_CONFIG: AnalyticsTemplateConfig = {
  metricIds: [],
  columnOrder: [...ANALYTICS_DIMENSIONS],
  grouping: "recruiter",
  chartType: "bar",
  filters: DEFAULT_ANALYTICS_FILTERS,
};

export const DEFAULT_ANALYTICS_VIEW_MODE: AnalyticsViewMode = "visual";
