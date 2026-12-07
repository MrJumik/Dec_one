"use client";

import { createContext, useContext, useMemo, type ReactNode } from "react";

import { useSession } from "@/features/auth/context/session-context";
import type { Role } from "@/features/auth/types/auth.types";

interface RoleContextValue {
  role: Role | null;
  isAdmin: boolean;
  isSuperAdmin: boolean;
  isTeamLead: boolean;
  isRecruiter: boolean;
  isHiringManager: boolean;
}

const RoleContext = createContext<RoleContextValue | null>(null);

interface RoleProviderProps {
  children: ReactNode;
}

function RoleProvider({ children }: RoleProviderProps) {
  const { session } = useSession();
  const role = session?.user.role ?? null;

  const value = useMemo<RoleContextValue>(() => {
    if (!role) {
      return {
        role: null,
        isAdmin: false,
        isSuperAdmin: false,
        isTeamLead: false,
        isRecruiter: false,
        isHiringManager: false,
      };
    }

    return {
      role,
      isAdmin: role === "admin",
      isSuperAdmin: role === "super_admin",
      isTeamLead: role === "team_lead",
      isRecruiter: role === "recruiter",
      isHiringManager: role === "hiring_manager",
    };
  }, [role]);

  return <RoleContext.Provider value={value}>{children}</RoleContext.Provider>;
}

function useRole(): RoleContextValue {
  const context = useContext(RoleContext);
  if (!context) {
    throw new Error("useRole must be used within RoleProvider");
  }
  return context;
}

export { RoleContext, RoleProvider, useRole };
