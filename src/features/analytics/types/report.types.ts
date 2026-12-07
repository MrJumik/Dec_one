import type {
  AnalyticsDimension,
  AnalyticsMetricResult,
  AnalyticsQuery,
  AnalyticsValueType,
} from "@/features/analytics/types/analytics.types";
import type { AnalyticsPeriodPreset } from "@/features/analytics/utils/analytics-period";

export type AnalyticsViewMode = "visual" | "table";
export type AnalyticsChartType = "bar" | "pie" | "line";

export interface AnalyticsDimensionOption {
  kind: AnalyticsDimension;
  id: string;
  labelKey?: string;
  label?: string;
  sortOrder?: number;
}

export interface AnalyticsReportData {
  metrics: AnalyticsMetricResult[];
  dimensions: AnalyticsDimensionOption[];
  query: AnalyticsQuery;
}

export interface AnalyticsApiResponse<T> {
  ok?: boolean;
  data: T;
}

export interface AnalyticsLabeledOption {
  id: string;
  label: string;
}

/** Label functions shared by charts, tables, exports and the drilldown. */
export interface AnalyticsLabelSet {
  metric: (metricId: string) => string;
  dimension: (dimension: string) => string;
  category: (dimension: string, key: string) => string;
  unit: (unit: AnalyticsValueType) => string;
}

export interface AnalyticsOptionsData {
  recruiters: AnalyticsLabeledOption[];
  departments: AnalyticsLabeledOption[];
  vacancies: AnalyticsLabeledOption[];
  sources: AnalyticsLabeledOption[];
  seniorities: AnalyticsLabeledOption[];
}

export interface AnalyticsFilterState {
  preset: AnalyticsPeriodPreset;
  date: string;
  from: string;
  to: string;
  monthCount: number;
  recruiterId: string;
  departmentId: string;
  vacancyId: string;
  sourceId: string;
  seniorityId: string;
  base: string;
}

export interface AnalyticsTemplateConfig {
  metricIds: string[];
  columnOrder: AnalyticsDimension[];
  grouping: AnalyticsDimension;
  chartType: AnalyticsChartType;
  filters: AnalyticsFilterState;
}

export interface AnalyticsTemplate {
  id: string;
  name: string;
  visibility: "personal" | "shared";
  ownerUserId: string;
  config: AnalyticsTemplateConfig;
  createdAt: string;
  updatedAt: string;
  canEdit?: boolean;
}

export interface AnalyticsExportRow {
  section: string;
  metric: string;
  dimensionKey: string;
  dimension: string;
  category: string;
  value: number;
  unit: string;
}

export interface AnalyticsDrilldownItem {
  metricId: string;
  metricLabel: string;
  dimension: AnalyticsDimension;
  categoryLabel: string;
  value: number;
  unit: string;
}
