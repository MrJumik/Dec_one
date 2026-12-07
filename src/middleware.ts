import createIntlMiddleware from "next-intl/middleware";
import { type NextRequest, NextResponse } from "next/server";

import { handleAuthMiddleware } from "@/features/auth/middleware/auth-middleware";
import { routing } from "@/i18n/routing";
import { isAllowedApiMutation } from "@/lib/auth/csrf";
import { applyBridgeCors, bridgePreflight } from "@/lib/bridge/cors";

const intlMiddleware = createIntlMiddleware(routing);

function mergeCookies(source: NextResponse, target: NextResponse): void {
  source.cookies.getAll().forEach((cookie) => {
    target.cookies.set(cookie);
  });
}

export async function middleware(request: NextRequest) {
  const preflight = bridgePreflight(request);
  if (preflight) return preflight;

  if (!isAllowedApiMutation(request)) {
    return applyBridgeCors(
      NextResponse.json(
        { code: "forbidden_origin", message: "Cross-site mutation rejected." },
        { status: 403 }
      ),
      request
    );
  }

  const intlResponse = intlMiddleware(request);

  if (intlResponse.headers.get("location")) {
    return applyBridgeCors(intlResponse, request);
  }

  const authResponse = await handleAuthMiddleware(request);

  // next-intl cookie changes must survive both redirects and normal responses.
  mergeCookies(intlResponse, authResponse);

  return applyBridgeCors(authResponse, request);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
