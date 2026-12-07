import { type NextRequest, NextResponse } from "next/server";

const ALLOWED_METHODS = "GET, POST, OPTIONS";
const ALLOWED_HEADERS = "authorization, content-type, x-api-key";

export function isBridgePath(pathname: string): boolean {
  return pathname.startsWith("/api/bridge/");
}

function isAllowedOrigin(origin: string, requestOrigin: string): boolean {
  if (origin === requestOrigin) return true;

  try {
    const url = new URL(origin);
    if (
      url.protocol === "chrome-extension:" ||
      url.protocol === "safari-web-extension:" ||
      url.protocol === "moz-extension:"
    ) {
      return true;
    }
    if (url.protocol === "http:" || url.protocol === "https:") {
      return url.hostname === "localhost" || url.hostname === "127.0.0.1";
    }
  } catch {
    return false;
  }

  return false;
}

export function applyBridgeCors(response: NextResponse, request: NextRequest): NextResponse {
  const origin = request.headers.get("origin");
  if (!origin || !isAllowedOrigin(origin, request.nextUrl.origin)) return response;

  response.headers.set("Access-Control-Allow-Origin", origin);
  response.headers.set("Access-Control-Allow-Methods", ALLOWED_METHODS);
  response.headers.set("Access-Control-Allow-Headers", ALLOWED_HEADERS);
  response.headers.set("Access-Control-Expose-Headers", "content-type");
  response.headers.set("Access-Control-Max-Age", "600");
  response.headers.append("Vary", "Origin");

  return response;
}

export function bridgePreflight(request: NextRequest): NextResponse | null {
  if (!isBridgePath(request.nextUrl.pathname) || request.method !== "OPTIONS") {
    return null;
  }

  return applyBridgeCors(new NextResponse(null, { status: 204 }), request);
}
