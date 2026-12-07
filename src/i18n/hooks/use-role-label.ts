"use client";

import { useTranslations } from "next-intl";

import {
  SYSTEM_ROLE_IDS,
  type Role,
  type SystemRole,
} from "@/features/auth/types/auth.types";
import { useAccessControlStore } from "@/lib/access-control/store";

function useRoleLabel(role: Role | null): string | null {
  const t = useTranslations("auth.roles");
  const roleRecord = useAccessControlStore((state) =>
    role ? state.roles.find((entry) => entry.id === role) : undefined
  );

  if (!role) {
    return null;
  }

  const isSystemRole = SYSTEM_ROLE_IDS.some((id) => id === role);
  return isSystemRole ? t(role as SystemRole) : (roleRecord?.name ?? role);
}

export { useRoleLabel };
