"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";

import { USER_MANAGEMENT_PERMISSION } from "@/features/auth/constants/user-management-access";
import { PermissionGuard } from "@/features/auth/guards/permission-guard";

interface UsersManagementGuardProps {
  children: ReactNode;
}

function UsersManagementGuard({ children }: UsersManagementGuardProps) {
  const t = useTranslations("users.access");

  return (
    <PermissionGuard
      permissions={[USER_MANAGEMENT_PERMISSION]}
      deniedTitle={t("restricted")}
      deniedDescription={t("permissionDenied")}
    >
      {children}
    </PermissionGuard>
  );
}

export { UsersManagementGuard };
