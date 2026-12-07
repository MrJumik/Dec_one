import type { AuthCredentials, Session } from "@/features/auth/types/auth.types";
import { fetchWithImpersonation } from "@/lib/auth/impersonation-client";

/**
 * Auth adapter boundary for future Supabase integration.
 * Credentials are verified by the server so the actor session cookie is signed
 * and cannot be forged from browser storage.
 */
export interface AuthAdapter {
  signIn(credentials: AuthCredentials): Promise<Session>;
  signOut(): Promise<void>;
  refreshSession(session: Session): Promise<Session>;
  getSession(): Promise<Session | null>;
}

class ServerAuthAdapter implements AuthAdapter {
  async signIn(credentials: AuthCredentials): Promise<Session> {
    const response = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(credentials),
      cache: "no-store",
    });

    if (!response.ok) {
      const error = (await response.json().catch(() => null)) as
        | { message?: string }
        | null;
      throw new Error(error?.message ?? "Unable to sign in.");
    }

    const data = (await response.json()) as { session: Session };
    return data.session;
  }

  async signOut(): Promise<void> {
    await fetchWithImpersonation("/api/auth/logout", { method: "POST" });
  }

  async refreshSession(session: Session): Promise<Session> {
    return session;
  }

  async getSession(): Promise<Session | null> {
    return null;
  }
}

function createAuthAdapter(): AuthAdapter {
  return new ServerAuthAdapter();
}

export { createAuthAdapter, ServerAuthAdapter };
