import { normalizeRoleId, type Session, type User } from "@/features/auth/types/auth.types";

export const SESSION_COOKIE_NAME = "december-one-session";

interface SessionCookiePayload {
  user: User;
  accessToken: string;
  expiresAt: string;
}

function encodeSessionPayload(session: Session): string {
  const payload: SessionCookiePayload = {
    user: session.user,
    accessToken: session.accessToken,
    expiresAt: session.expiresAt,
  };

  return encodeURIComponent(JSON.stringify(payload));
}

function decodeSessionPayload(value: string): Session | null {
  try {
    const payload = JSON.parse(decodeURIComponent(value)) as SessionCookiePayload;

    const role = normalizeRoleId(payload.user?.role);
    if (!payload.user?.id || !role || !payload.expiresAt) {
      return null;
    }

    if (new Date(payload.expiresAt).getTime() <= Date.now()) {
      return null;
    }

    return {
      user: { ...payload.user, role },
      accessToken: payload.accessToken,
      expiresAt: payload.expiresAt,
    };
  } catch {
    return null;
  }
}

function parseSessionCookie(value: string | undefined | null): Session | null {
  if (!value) {
    return null;
  }

  return decodeSessionPayload(value);
}

function isAuthenticatedSession(session: Session | null): session is Session {
  if (!session) {
    return false;
  }

  return new Date(session.expiresAt).getTime() > Date.now();
}

function getSessionMaxAgeSeconds(session: Session): number {
  const remainingSeconds = Math.floor(
    (new Date(session.expiresAt).getTime() - Date.now()) / 1000
  );

  return Math.max(remainingSeconds, 60);
}

function setClientSessionCookie(session: Session): void {
  if (typeof document === "undefined") {
    return;
  }

  const maxAge = getSessionMaxAgeSeconds(session);

  document.cookie = `${SESSION_COOKIE_NAME}=${encodeSessionPayload(session)}; path=/; max-age=${maxAge}; SameSite=Lax`;
}

function clearClientSessionCookie(): void {
  if (typeof document === "undefined") {
    return;
  }

  document.cookie = `${SESSION_COOKIE_NAME}=; path=/; max-age=0; SameSite=Lax`;
}

export {
  clearClientSessionCookie,
  isAuthenticatedSession,
  parseSessionCookie,
  setClientSessionCookie,
};
