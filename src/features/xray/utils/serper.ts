import {
  XRayServiceError,
  type XRayErrorCode,
} from "@/features/xray/utils/errors";

export const XRAY_SERPER_PAGE_SIZE = 10;
export const XRAY_MAX_SERPER_PAGE = 10;

const SERPER_SEARCH_ENDPOINT = "https://google.serper.dev/search";
const SERPER_TIMEOUT_MS = 15_000;

export interface XRaySerperHit {
  title: string;
  url: string;
  snippet: string;
  domain: string;
  position: number;
}

export interface XRaySerperRequestContext {
  sourceId?: string;
  sourceLabel?: string;
}

interface XRaySerperOrganicResult {
  title?: unknown;
  link?: unknown;
  snippet?: unknown;
  position?: unknown;
}

interface XRaySerperSearchPayload {
  organic?: XRaySerperOrganicResult[];
  message?: unknown;
  statusCode?: unknown;
}

function getSerperApiKey(): string {
  const apiKey = process.env.SERPER_API_KEY?.trim();

  if (!apiKey) {
    throw new XRayServiceError(
      "MISSING_API_KEY",
      "Не налаштовано SERPER_API_KEY. Додайте ключ у файл .env.local і перезапустіть сервер.",
      503
    );
  }

  return apiKey;
}

function redact(value: string): string {
  const apiKey = process.env.SERPER_API_KEY?.trim();
  if (!apiKey || apiKey.length < 8) {
    return value;
  }
  return value.includes(apiKey) ? value.split(apiKey).join("[redacted]") : value;
}

function domainFromUrl(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

function normalizeHits(payload: XRaySerperSearchPayload): XRaySerperHit[] {
  return (payload.organic ?? []).flatMap((item, index) => {
    if (typeof item.title !== "string" || typeof item.link !== "string") {
      return [];
    }

    return [
      {
        title: item.title,
        url: item.link,
        snippet: typeof item.snippet === "string" ? item.snippet : "",
        domain: domainFromUrl(item.link),
        position: typeof item.position === "number" ? item.position : index + 1,
      },
    ];
  });
}

function isTimeoutError(error: unknown): boolean {
  if (!(error instanceof Error)) {
    return false;
  }
  return error.name === "TimeoutError" || error.name === "AbortError";
}

function extractApiMessage(raw: string): string {
  try {
    const parsed = JSON.parse(raw) as { message?: unknown; error?: unknown };
    if (typeof parsed.message === "string" && parsed.message.trim()) {
      return redact(parsed.message.trim());
    }
    if (typeof parsed.error === "string" && parsed.error.trim()) {
      return redact(parsed.error.trim());
    }
  } catch {
    // Fall through to raw text.
  }

  const compact = raw.replaceAll(/\s+/g, " ").trim();
  return compact ? redact(compact.slice(0, 180)) : "";
}

function userMessageForHttp(
  status: number,
  apiMessage: string
): { code: XRayErrorCode; message: string; type: string } {
  if (status === 401 || status === 403) {
    return {
      code: "INVALID_API_KEY",
      type: "auth",
      message: apiMessage
        ? `Serper відхилив API key (HTTP ${status}): ${apiMessage}`
        : `Serper відхилив API key (HTTP ${status}). Перевірте SERPER_API_KEY у .env.local.`,
    };
  }

  if (status === 429) {
    return {
      code: "RATE_LIMIT",
      type: "rate_limit",
      message: apiMessage
        ? `Перевищено ліміт запитів до Serper (HTTP 429): ${apiMessage}`
        : "Перевищено ліміт запитів до Serper. Зачекайте хвилину і спробуйте знову.",
    };
  }

  if (status === 400) {
    return {
      code: "BAD_REQUEST",
      type: "bad_request",
      message: apiMessage
        ? `Serper відхилив пошуковий запит (HTTP 400): ${apiMessage}`
        : "Serper відхилив пошуковий запит (HTTP 400).",
    };
  }

  if (status >= 500) {
    return {
      code: "UPSTREAM",
      type: "upstream",
      message: apiMessage
        ? `Serper повернув помилку сервера (HTTP ${status}): ${apiMessage}`
        : `Serper повернув помилку сервера (HTTP ${status}).`,
    };
  }

  return {
    code: "UPSTREAM",
    type: "http_error",
    message: apiMessage
      ? `Serper повернув HTTP ${status}: ${apiMessage}`
      : `Serper повернув HTTP ${status}.`,
  };
}

function logSerperFailure(details: {
  type: string;
  status?: number;
  message: string;
  sourceId?: string;
  sourceLabel?: string;
  query: string;
}): void {
  console.error("[xray:serper]", {
    type: details.type,
    status: details.status ?? null,
    message: redact(details.message),
    source: details.sourceId ?? null,
    sourceLabel: details.sourceLabel ?? null,
    query: details.query,
  });
}

export async function searchWithSerper(
  query: string,
  page = 1,
  context: XRaySerperRequestContext = {}
): Promise<{ hits: XRaySerperHit[]; page: number }> {
  const apiKey = getSerperApiKey();
  const safePage = Math.max(1, Math.min(page, XRAY_MAX_SERPER_PAGE));

  let response: Response;

  try {
    response = await fetch(SERPER_SEARCH_ENDPOINT, {
      method: "POST",
      headers: {
        "X-API-KEY": apiKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        q: query,
        page: safePage,
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(SERPER_TIMEOUT_MS),
    });
  } catch (error) {
    if (isTimeoutError(error)) {
      const message =
        "Перевищено час очікування відповіді Serper. Спробуйте ще раз.";
      logSerperFailure({
        type: "timeout",
        message,
        query,
        sourceId: context.sourceId,
        sourceLabel: context.sourceLabel,
      });
      throw new XRayServiceError("TIMEOUT", message, 504);
    }

    const message =
      "Не вдалося з'єднатися з Serper. Перевірте інтернет-з'єднання і спробуйте ще раз.";
    logSerperFailure({
      type: "network",
      message: error instanceof Error ? error.message : message,
      query,
      sourceId: context.sourceId,
      sourceLabel: context.sourceLabel,
    });
    throw new XRayServiceError("NETWORK", message, 502);
  }

  if (!response.ok) {
    const raw = await response.text();
    const apiMessage = extractApiMessage(raw);
    const mapped = userMessageForHttp(response.status, apiMessage);
    logSerperFailure({
      type: mapped.type,
      status: response.status,
      message: apiMessage || mapped.message,
      query,
      sourceId: context.sourceId,
      sourceLabel: context.sourceLabel,
    });
    throw new XRayServiceError(
      mapped.code,
      mapped.message,
      response.status === 400 ||
        response.status === 401 ||
        response.status === 403 ||
        response.status === 429
        ? response.status
        : mapped.code === "RATE_LIMIT"
          ? 429
          : 502
    );
  }

  let payload: XRaySerperSearchPayload;
  try {
    payload = (await response.json()) as XRaySerperSearchPayload;
  } catch {
    const message = "Serper повернув відповідь, яку не вдалося прочитати як JSON.";
    logSerperFailure({
      type: "invalid_response",
      status: response.status,
      message,
      query,
      sourceId: context.sourceId,
      sourceLabel: context.sourceLabel,
    });
    throw new XRayServiceError("INVALID_RESPONSE", message, 502);
  }

  if (payload === null || typeof payload !== "object") {
    const message = "Serper повернув неочікуваний формат відповіді.";
    logSerperFailure({
      type: "invalid_response",
      status: response.status,
      message,
      query,
      sourceId: context.sourceId,
      sourceLabel: context.sourceLabel,
    });
    throw new XRayServiceError("INVALID_RESPONSE", message, 502);
  }

  return {
    hits: normalizeHits(payload),
    page: safePage,
  };
}
