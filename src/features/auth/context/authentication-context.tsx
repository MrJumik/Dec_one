"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";

import { createAuthAdapter } from "@/features/auth/services/auth.service";
import { useSession } from "@/features/auth/context/session-context";
import { useImpersonation } from "@/features/auth/providers/impersonation-provider";
import { ROUTES } from "@/lib/constants/routes";
import type { AuthCredentials, AuthState, Session } from "@/features/auth/types/auth.types";

interface AuthenticationContextValue extends AuthState {
  signIn: (credentials: AuthCredentials) => Promise<Session>;
  signOut: () => Promise<void>;
}

const AuthenticationContext = createContext<AuthenticationContextValue | null>(null);

interface AuthenticationProviderProps {
  children: ReactNode;
}

function AuthenticationProvider({ children }: AuthenticationProviderProps) {
  const router = useRouter();
  const { session, setSession, clearSession } = useSession();
  const { isImpersonating, exit } = useImpersonation();
  const [isLoading, setIsLoading] = useState(false);

  const authAdapter = useMemo(() => createAuthAdapter(), []);

  const signIn = useCallback(
    async (credentials: AuthCredentials) => {
      setIsLoading(true);
      try {
        const nextSession = await authAdapter.signIn(credentials);
        setSession(nextSession);
        router.refresh();
        return nextSession;
      } finally {
        setIsLoading(false);
      }
    },
    [authAdapter, router, setSession]
  );

  const signOut = useCallback(async () => {
    setIsLoading(true);
    try {
      // In a temporary tab, sign out must revoke only the impersonation session.
      // The shared Super Administrator actor session stays intact in its tab.
      if (isImpersonating) {
        await exit();
        return;
      }

      await authAdapter.signOut();
      clearSession();
      router.refresh();
      router.push(ROUTES.LOGIN);
    } finally {
      setIsLoading(false);
    }
  }, [authAdapter, clearSession, exit, isImpersonating, router]);

  const value = useMemo<AuthenticationContextValue>(
    () => ({
      isAuthenticated: session !== null,
      isLoading,
      session,
      user: session?.user ?? null,
      signIn,
      signOut,
    }),
    [isLoading, session, signIn, signOut]
  );

  return (
    <AuthenticationContext.Provider value={value}>{children}</AuthenticationContext.Provider>
  );
}

function useAuth(): AuthenticationContextValue {
  const context = useContext(AuthenticationContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthenticationProvider");
  }
  return context;
}

export { AuthenticationContext, AuthenticationProvider, useAuth };
