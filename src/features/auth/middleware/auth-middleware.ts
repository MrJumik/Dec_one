import { NextResponse, type NextRequest } from "next/server";

import { ROUTES } from "@/lib/constants/routes";
import { getDefaultRouteForRole } from "@/features/auth/utils/home-route";
import { isPublicRoute, normalizePathname } from "@/features/auth/utils/route-access";
import { verifyActorSessionToken } from "@/lib/auth/edge-session-token";
import { ACTOR_SESSION_COOKIE } from "@/lib/auth/session-token-types";

function shouldSkipMiddleware(pathname: string): boolean {
  return (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/favicon") ||
    pathname.startsWith("/api") ||
    pathname.includes(".")
  );
}

function createLoginRedirect(request: NextRequest, callbackPath: string): NextResponse {
  const loginUrl = new URL(ROUTES.LOGIN, request.url);
  loginUrl.searchParams.set("callbackUrl", callbackPath);
  return NextResponse.redirect(loginUrl);
}

async function handleAuthMiddleware(request: NextRequest): Promise<NextResponse> {
  const pathname = normalizePathname(request.nextUrl.pathname);

  if (shouldSkipMiddleware(pathname)) {
    return NextResponse.next();
  }

  // Page access follows the signed httpOnly cookie only. The browser-readable
  // session cookie is presentation state and must never gate protected routes.
  const actor = await verifyActorSessionToken(
    request.cookies.get(ACTOR_SESSION_COOKIE)?.value
  );

  if (isPublicRoute(pathname)) {
    if (actor && pathname === ROUTES.LOGIN) {
      const home = getDefaultRouteForRole(actor.role);
      return NextResponse.redirect(new URL(home, request.url));
    }

    return NextResponse.next();
  }

  if (!actor) {
    return createLoginRedirect(request, pathname);
  }

  return NextResponse.next();
}

export { handleAuthMiddleware };
