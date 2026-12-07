"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";

import { AccessDeniedPage } from "@/features/auth/components/access-denied-page";
import { usePermissions } from "@/features/auth/context/permission-context";
import type { Permission } from "@/features/auth/types/auth.types";

interface PermissionGuardProps {
  children: ReactNode;
  permissions: Permission[];
  mode?: "any" | "all";
  fallback?: ReactNode;
  deniedTitle?: string;
  deniedDescription?: string;
}

function PermissionGuard({
  children,
  permissions,
  mode = "all",
  fallback,
  deniedTitle,
  deniedDescription,
}: PermissionGuardProps) {
  const { hasAnyPermission, hasAllPermissions } = usePermissions();
  const tAccessDenied = useTranslations("auth.accessDenied");
  const tPermissions = useTranslations("auth.permissions");

  const isAllowed =
    mode === "any"
      ? hasAnyPermission(permissions)
      : hasAllPermissions(permissions);

  if (isAllowed) {
    return children;
  }

  if (fallback) {
    return fallback;
  }

  const requiredLabel = permissions
    .map((permission) => tPermissions(permission))
    .join(mode === "any" ? " or " : " and ");

  return (
    <AccessDeniedPage
      title={deniedTitle ?? tAccessDenied("title")}
      description={
        deniedDescription ??
        tAccessDenied("permissionRestricted", { label: requiredLabel })
      }
      requiredLabel={requiredLabel}
    />
  );
}

export { PermissionGuard };
