export type SystemHealthStatus = "operational" | "degraded" | "outage";

export type TechnicalEventSeverity = "info" | "warning" | "error";

export interface TechnicalEvent {
  id: string;
  timestamp: string;
  title: string;
  description: string;
  severity: TechnicalEventSeverity;
}

export interface SystemErrorItem {
  id: string;
  timestamp: string;
  source: string;
  message: string;
}

export interface RoleDistributionItem {
  role: string;
  count: number;
}
