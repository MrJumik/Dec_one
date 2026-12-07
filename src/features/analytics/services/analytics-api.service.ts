import { ANALYTICS_FILTER_KEYS } from "@/features/analytics/constants/analytics-report-defaults";
import type { AnalyticsQuery } from "@/features/analytics/types/analytics.types";
import type {
  AnalyticsApiResponse,
  AnalyticsOptionsData,
  AnalyticsReportData,
  AnalyticsTemplate,
  AnalyticsTemplateConfig,
} from "@/features/analytics/types/report.types";

async function readResponse<T>(response: Response): Promise<T> {
  const payload = (await response.json().catch(() => null)) as
    | (Partial<AnalyticsApiResponse<T>> & { code?: string; message?: string })
    | null;

  if (!response.ok) {
    throw new Error(payload?.message ?? `Analytics request failed (${response.status})`);
  }

  if (!payload || typeof payload !== "object") {
    throw new Error("Invalid analytics response");
  }

  if ("data" in payload && payload.data !== undefined) {
    return payload.data as T;
  }

  return payload as T;
}

function buildQueryString(query: AnalyticsQuery): string {
  const params = new URLSearchParams({
    from: query.from,
    to: query.to,
  });

  for (const key of ANALYTICS_FILTER_KEYS) {
    const value = query[key];
    if (value && value !== "all") params.set(key, value);
  }

  return params.toString();
}

export async function fetchAnalyticsReport(query: AnalyticsQuery): Promise<AnalyticsReportData> {
  const response = await fetch(`/api/analytics?${buildQueryString(query)}`, {
    credentials: "same-origin",
  });
  return readResponse<AnalyticsReportData>(response);
}

export async function fetchAnalyticsOptions(): Promise<AnalyticsOptionsData> {
  const response = await fetch("/api/analytics/options", { credentials: "same-origin" });
  return readResponse<AnalyticsOptionsData>(response);
}

export async function fetchAnalyticsTemplates(): Promise<AnalyticsTemplate[]> {
  const response = await fetch("/api/analytics/templates", { credentials: "same-origin" });
  return readResponse<AnalyticsTemplate[]>(response);
}

export interface SaveAnalyticsTemplateInput {
  name: string;
  config: AnalyticsTemplateConfig;
  visibility: AnalyticsTemplate["visibility"];
}

export async function createAnalyticsTemplate(
  input: SaveAnalyticsTemplateInput
): Promise<AnalyticsTemplate> {
  const response = await fetch("/api/analytics/templates", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "same-origin",
    body: JSON.stringify(input),
  });
  return readResponse<AnalyticsTemplate>(response);
}

export async function updateAnalyticsTemplate(
  id: string,
  input: SaveAnalyticsTemplateInput
): Promise<AnalyticsTemplate> {
  const response = await fetch(`/api/analytics/templates/${encodeURIComponent(id)}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    credentials: "same-origin",
    body: JSON.stringify(input),
  });
  return readResponse<AnalyticsTemplate>(response);
}

export async function deleteAnalyticsTemplate(id: string): Promise<void> {
  const response = await fetch(`/api/analytics/templates/${encodeURIComponent(id)}`, {
    method: "DELETE",
    credentials: "same-origin",
  });
  if (!response.ok) {
    const payload = (await response.json().catch(() => null)) as { message?: string } | null;
    throw new Error(payload?.message ?? "Failed to delete report template");
  }
}
