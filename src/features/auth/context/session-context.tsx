"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import {
  clearClientSessionCookie,
  isAuthenticatedSession,
  setClientSessionCookie,
} from "@/features/auth/utils/session-cookie";
import { normalizeRoleId, type Session } from "@/features/auth/types/auth.types";
import { removeStorageItem, readStorageItem, writeStorageItem } from "@/lib/storage/local-storage";
import { STORAGE_KEYS } from "@/lib/storage/storage-keys";

interface SessionContextValue {
  session: Session | null;
  setSession: (session: Session | null) => void;
  setTransientSession: (session: Session | null) => void;
  clearSession: () => void;
}

const SessionContext = createContext<SessionContextValue | null>(null);

interface SessionProviderProps {
  children: ReactNode;
  initialSession?: Session | null;
}

function SessionProvider({
  children,
  initialSession = null,
}: SessionProviderProps) {
  const [session, setSessionState] = useState<Session | null>(initialSession);

  useEffect(() => {
    if (initialSession) {
      return;
    }

    const storedSession = readStorageItem<Session | null>(STORAGE_KEYS.SESSION, null);
    if (storedSession && isAuthenticatedSession(storedSession)) {
      const role = normalizeRoleId(storedSession.user.role) ?? storedSession.user.role;
      const normalizedSession: Session = {
        ...storedSession,
        user: { ...storedSession.user, role },
      };

      setSessionState(normalizedSession);
      setClientSessionCookie(normalizedSession);
    }
  }, [initialSession]);

  const setSession = useCallback((nextSession: Session | null) => {
    setSessionState(nextSession);

    if (nextSession) {
      setClientSessionCookie(nextSession);
      writeStorageItem(STORAGE_KEYS.SESSION, nextSession);
      return;
    }

    clearClientSessionCookie();
    removeStorageItem(STORAGE_KEYS.SESSION);
  }, []);

  /**
   * Replaces the in-memory session without touching shared browser storage.
   * Used by tab-scoped impersonation so the actor's tab stays untouched.
   */
  const setTransientSession = useCallback((nextSession: Session | null) => {
    setSessionState(nextSession);
  }, []);

  const clearSession = useCallback(() => {
    setSessionState(null);
    clearClientSessionCookie();
    removeStorageItem(STORAGE_KEYS.SESSION);
  }, []);

  const value = useMemo(
    () => ({
      session,
      setSession,
      setTransientSession,
      clearSession,
    }),
    [session, setSession, setTransientSession, clearSession]
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

function useSession(): SessionContextValue {
  const context = useContext(SessionContext);
  if (!context) {
    throw new Error("useSession must be used within SessionProvider");
  }
  return context;
}

export { SessionContext, SessionProvider, useSession };
