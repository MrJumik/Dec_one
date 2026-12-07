"use client";

import { createContext, useContext, useMemo, type ReactNode } from "react";

import type {
  DataScopeModule,
  Permission,
  PermissionModule,
  Role,
} from "@/features/auth/types/auth.types";
import {
  hasAccessPermission,
  hasAllAccessPermissions,
  hasAnyAccessPermission,
  canAccessModule,
} from "@/lib/access-control/effective-permissions";
import { useEffectiveAccess } from "@/lib/access-control/hooks";
import type { ResolvedScope } from "@/lib/access-control/types";

interface PermissionContextValue {
  role: Role | null;
  roleName: string;
  permissions: Permission[];
  scopes: Record<DataScopeModule, ResolvedScope>;
  hasPermission: (permission: Permission) => boolean;
  hasAnyPermission: (permissions: Permission[]) => boolean;
  hasAllPermissions: (permissions: Permission[]) => boolean;
  canAccessModule: (module: PermissionModule) => boolean;
}

const PermissionContext = createContext<PermissionContextValue | null>(null);

interface PermissionProviderProps {
  children: ReactNode;
}

function PermissionProvider({ children }: PermissionProviderProps) {
  const { access } = useEffectiveAccess();

  const value = useMemo<PermissionContextValue>(
    () => ({
      role: access.role,
      roleName: access.roleName,
      permissions: access.permissions,
      scopes: access.scopes,
      hasPermission: (permission: Permission) => hasAccessPermission(access, permission),
      hasAnyPermission: (required: Permission[]) => hasAnyAccessPermission(access, required),
      hasAllPermissions: (required: Permission[]) => hasAllAccessPermissions(access, required),
      canAccessModule: (module: PermissionModule) => canAccessModule(access, module),
    }),
    [access]
  );

  return (
    <PermissionContext.Provider value={value}>{children}</PermissionContext.Provider>
  );
}

function usePermissions(): PermissionContextValue {
  const context = useContext(PermissionContext);
  if (!context) {
    throw new Error("usePermissions must be used within PermissionProvider");
  }
  return context;
}

function usePermission(permission: Permission): boolean {
  const { hasPermission: checkPermission } = usePermissions();
  return checkPermission(permission);
}

export { PermissionContext, PermissionProvider, usePermission, usePermissions };
