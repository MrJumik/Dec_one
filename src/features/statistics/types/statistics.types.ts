export type StatisticsDatePreset =
  | "today"
  | "week"
  | "month"
  | "quarter"
  | "year"
  | "custom";

export interface StatisticsFiltersState {
  recruiter: string;
  department: string;
  position: string;
  datePreset: StatisticsDatePreset;
  customFrom: string;
  customTo: string;
}

export interface FilteredStatisticsMetrics {
  candidatesAdded: number;
  interviews: number;
  securityPassed: number;
  offers: number;
  hired: number;
  rejected: number;
  timeToHireDays: number | null;
  pipelineConversion: number;
  activeCandidates: number;
  funnelStages: Array<{
    id: string;
    label: string;
    count: number;
    percentage: number;
    color: string;
  }>;
}

export const DEFAULT_STATISTICS_FILTERS: StatisticsFiltersState = {
  recruiter: "all",
  department: "all",
  position: "all",
  datePreset: "month",
  customFrom: "",
  customTo: "",
};

export interface StatisticsExportRow {
  metric: string;
  value: string;
}
