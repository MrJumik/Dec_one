export type XRayErrorCode =
  | "EMPTY_QUERY"
  | "EMPTY_NAME"
  | "EMPTY_FILTERS"
  | "NO_SOURCES"
  | "QUERY_TOO_LONG"
  | "INVALID_PROVIDER"
  | "MISSING_API_KEY"
  | "INVALID_API_KEY"
  | "RATE_LIMIT"
  | "BAD_REQUEST"
  | "TIMEOUT"
  | "INVALID_RESPONSE"
  | "UPSTREAM"
  | "NETWORK"
  | "UNKNOWN";

export class XRayServiceError extends Error {
  readonly code: XRayErrorCode;
  readonly status: number;

  constructor(code: XRayErrorCode, message: string, status: number) {
    super(message);
    this.name = "XRayServiceError";
    this.code = code;
    this.status = status;
  }
}

export interface XRayPublicError {
  code: XRayErrorCode;
  message: string;
  status: number;
}

export function toPublicXRayError(error: unknown): XRayPublicError {
  if (error instanceof XRayServiceError) {
    return {
      code: error.code,
      message: error.message,
      status: error.status,
    };
  }

  return {
    code: "UNKNOWN",
    message: "Сталася неочікувана помилка. Спробуйте ще раз за кілька секунд.",
    status: 500,
  };
}
