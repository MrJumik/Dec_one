import type { NextRequest } from "next/server";

const MUTATION_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

function isSafeApiPath(pathname: string): boolean {
  // The bridge is authenticated by an API key, not by browser cookies, and is
  // called from chrome-extension:// origins. CSRF origin checks do not apply.
  if (pathname.startsWith("/api/bridge/")) return true;
  return !pathname.startsWith("/api");
}

/**
 * Browser-origin check for state-changing API requests.
 *
 * Browsers always send `Origin` on unsafe methods. Requests without an Origin
 * header are treated as non-browser clients and are allowed; explicit
 * cross-site markers are rejected.
 */
export function isAllowedApiMutation(request: NextRequest): boolean {
  const pathname = request.nextUrl.pathname;
  if (isSafeApiPath(pathname) || !MUTATION_METHODS.has(request.method)) {
    return true;
  }

  const origin = request.headers.get("origin");
  if (origin) {
    try {
      return new URL(origin).origin === request.nextUrl.origin;
    } catch {
      return false;
    }
  }

  const fetchSite = request.headers.get("sec-fetch-site");
  return fetchSite !== "cross-site" && fetchSite !== "same-site";
}
