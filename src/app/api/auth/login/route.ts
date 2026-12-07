import { NextResponse } from "next/server";

import type { AuthCredentials, Session } from "@/features/auth/types/auth.types";
import {
  buildLoginRateLimitKey,
  checkLoginRateLimit,
  clearLoginFailures,
  recordLoginFailure,
} from "@/features/auth/utils/login-rate-limit";
import { ACTOR_SESSION_COOKIE, createActorSessionToken } from "@/lib/auth/session-token";
import { verifyServerCredentials } from "@/lib/auth/server-user-catalog";

const SESSION_DURATION_MS = 1000 * 60 * 60 * 8;
const REMEMBER_ME_DURATION_MS = 1000 * 60 * 60 * 24 * 30;

export async function POST(request: Request) {
  let credentials: AuthCredentials;
  try {
    credentials = (await request.json()) as AuthCredentials;
  } catch {
    return NextResponse.json(
      { code: "invalid_request", message: "Invalid request body." },
      { status: 400 }
    );
  }

  if (!credentials?.email || !credentials?.password) {
    return NextResponse.json(
      { code: "invalid_request", message: "Email and password are required." },
      { status: 400 }
    );
  }

  const rateLimitKey = buildLoginRateLimitKey(request, credentials.email);
  const rateLimit = checkLoginRateLimit(rateLimitKey);
  if (!rateLimit.allowed) {
    return NextResponse.json(
      { code: "too_many_attempts", message: "Too many login attempts. Try again later." },
      { status: 429, headers: { "Retry-After": String(rateLimit.retryAfterSeconds) } }
    );
  }

  const user = await verifyServerCredentials(credentials.email, credentials.password);
  if (!user) {
    const failure = recordLoginFailure(rateLimitKey);
    return NextResponse.json(
      { code: "invalid_credentials", message: "Invalid email or password." },
      {
        status: failure.allowed ? 401 : 429,
        headers: failure.allowed ? undefined : { "Retry-After": String(failure.retryAfterSeconds) },
      }
    );
  }

  clearLoginFailures(rateLimitKey);

  const durationMs = credentials.rememberMe ? REMEMBER_ME_DURATION_MS : SESSION_DURATION_MS;
  const expiresAt = new Date(Date.now() + durationMs).toISOString();
  const session: Session = {
    user: user.authUser,
    accessToken: `server-token-${user.id}`,
    expiresAt,
  };

  const response = NextResponse.json(
    { session },
    { headers: { "Cache-Control": "no-store" } }
  );
  response.cookies.set({
    name: ACTOR_SESSION_COOKIE,
    value: createActorSessionToken({
      userId: user.id,
      fullName: user.fullName,
      role: user.role,
      expiresAt,
    }),
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: Math.floor(durationMs / 1000),
  });

  return response;
}
