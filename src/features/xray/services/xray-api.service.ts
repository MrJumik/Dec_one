import type {
  XRayAnalyticsRange,
  XRayAnalyticsSummary,
  XRayHistoryItem,
  XRaySearchFilters,
  XRaySearchProviderId,
  XRaySearchResponse,
} from "@/features/xray/types/xray.types";
import type { XRayUrlAvailability } from "@/features/xray/utils/url-status";
import type { XRaySourceId } from "@/features/xray/utils/sources";

export class XRayApiError extends Error {
  readonly code?: string;

  constructor(message: string, code?: string) {
    super(message);
    this.name = "XRayApiError";
    this.code = code;
  }
}

function readMessage(payload: unknown, status: number): string {
  if (payload && typeof payload === "object") {
    const record = payload as Record<string, unknown>;
    const nested = record.error;
    const nestedMessage =
      nested && typeof nested === "object"
        ? (nested as { message?: unknown }).message
        : undefined;
    if (typeof nestedMessage === "string" && nestedMessage) {
      return nestedMessage;
    }
    if (typeof record.message === "string" && record.message) {
      return record.message;
    }
  }
  return `Request failed with status ${status}.`;
}

async function readResponse<T>(response: Response): Promise<T> {
  const payload: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const error =
      payload && typeof payload === "object"
        ? (payload as { error?: { code?: unknown } }).error
        : undefined;
    const code = error && typeof error.code === "string" ? error.code : undefined;
    throw new XRayApiError(readMessage(payload, response.status), code);
  }
  return payload as T;
}

interface XRaySearchRequest {
  filters: XRaySearchFilters;
  provider?: XRaySearchProviderId;
  sourcePages?: Partial<Record<XRaySourceId, number>>;
}

export async function runXRaySearchApi(
  input: XRaySearchRequest
): Promise<XRaySearchResponse> {
  const response = await fetch("/api/xray/search", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      provider: input.provider ?? "serper",
      filters: input.filters,
      sourcePages: input.sourcePages ?? {},
    }),
  });
  return readResponse<XRaySearchResponse>(response);
}

export async function checkXRayUrlsApi(
  urls: string[]
): Promise<Record<string, XRayUrlAvailability>> {
  const response = await fetch("/api/xray/url-status", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ urls }),
  });
  const payload = await readResponse<{
    ok: boolean;
    statuses?: Record<string, XRayUrlAvailability>;
  }>(response);
  return payload.statuses ?? {};
}

export async function fetchXRayHistory(): Promise<XRayHistoryItem[]> {
  const response = await fetch("/api/xray/history", { cache: "no-store" });
  const payload = await readResponse<{ ok: boolean; items?: unknown }>(response);
  if (!Array.isArray(payload.items)) {
    return [];
  }
  return payload.items.filter(
    (item): item is XRayHistoryItem =>
      Boolean(item) && typeof item === "object" && "id" in item
  );
}

export async function createXRayHistoryApi(
  item: XRayHistoryItem
): Promise<XRayHistoryItem> {
  const response = await fetch("/api/xray/history", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ item }),
  });
  const payload = await readResponse<{ ok: boolean; item?: XRayHistoryItem }>(
    response
  );
  if (!payload.item) {
    throw new Error("History response did not include the saved item.");
  }
  return payload.item;
}

export async function deleteXRayHistoryApi(id: string): Promise<void> {
  const response = await fetch(`/api/xray/history/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
  await readResponse<{ ok: boolean }>(response);
}

export async function fetchXRayAnalyticsSummary(
  range?: XRayAnalyticsRange
): Promise<XRayAnalyticsSummary> {
  const params = new URLSearchParams();
  if (range) {
    params.set("from", range.from);
    params.set("to", range.to);
  }
  const query = params.toString();
  const response = await fetch(
    query ? `/api/xray/analytics?${query}` : "/api/xray/analytics",
    { cache: "no-store" }
  );
  const payload = await readResponse<{
    ok: boolean;
    summary?: XRayAnalyticsSummary;
  }>(response);
  if (!payload.summary) {
    throw new Error("Analytics response did not include a summary.");
  }
  return payload.summary;
}
