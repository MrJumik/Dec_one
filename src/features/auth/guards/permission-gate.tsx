"use client";

import type { ReactNode } from "react";

import { usePermissions } from "@/features/auth/context/permission-context";
import type { Permission } from "@/features/auth/types/auth.types";

interface PermissionGateProps {
  children: ReactNode;
  permission?: Permission;
  permissions?: Permission[];
  mode?: "any" | "all";
  fallback?: ReactNode;
}

function PermissionGate({
  children,
  permission,
  permissions,
  mode = "all",
  fallback = null,
}: PermissionGateProps) {
  const { hasPermission, hasAnyPermission, hasAllPermissions } = usePermissions();

  const required = permissions ?? (permission ? [permission] : []);

  if (required.length === 0) {
    return children;
  }

  const isAllowed =
    mode === "any"
      ? hasAnyPermission(required)
      : required.length === 1
        ? hasPermission(required[0])
        : hasAllPermissions(required);

  return isAllowed ? children : fallback;
}

export { PermissionGate };
