"use client";

import { useMemo } from "react";
import { useTranslations } from "next-intl";

import {
  SYSTEM_ROLE_IDS,
  isProtectedRole,
  type SystemRole,
} from "@/features/auth/types/auth.types";
import { useAccessControlStore } from "@/lib/access-control/store";

export interface RoleOption {
  value: string;
  label: string;
}

export function useRoleOptions(): RoleOption[] {
  const roles = useAccessControlStore((state) => state.roles);
  const tRoles = useTranslations("auth.roles");

  return useMemo(
    () =>
      roles
        .filter((role) => role.status === "active" && !isProtectedRole(role.id))
        .map((role) => {
          const isSystemRole = SYSTEM_ROLE_IDS.some((id) => id === role.id);
          return {
            value: role.id,
            label: isSystemRole ? tRoles(role.id as SystemRole) : role.name,
          };
        }),
    [roles, tRoles]
  );
}
