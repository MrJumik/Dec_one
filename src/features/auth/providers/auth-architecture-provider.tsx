"use client";

import type { ReactNode } from "react";

import { SessionUserSync } from "@/features/auth/components/session-user-sync";
import { AuthenticationProvider } from "@/features/auth/context/authentication-context";
import { ImpersonationProvider } from "@/features/auth/providers/impersonation-provider";
import { PermissionProvider } from "@/features/auth/context/permission-context";
import { RoleProvider } from "@/features/auth/context/role-context";
import { SessionProvider } from "@/features/auth/context/session-context";
import type { Session } from "@/features/auth/types/auth.types";

interface AuthArchitectureProviderProps {
  children: ReactNode;
  initialSession?: Session | null;
}

/**
 * Composes session, authentication, role, and permission providers.
 * Wire into the app root when authentication is enabled.
 */
function AuthArchitectureProvider({
  children,
  initialSession,
}: AuthArchitectureProviderProps) {
  return (
    <SessionProvider initialSession={initialSession}>
      <ImpersonationProvider>
        <AuthenticationProvider>
          <RoleProvider>
            <PermissionProvider>
              <SessionUserSync />
              {children}
            </PermissionProvider>
          </RoleProvider>
        </AuthenticationProvider>
      </ImpersonationProvider>
    </SessionProvider>
  );
}

export { AuthArchitectureProvider };
