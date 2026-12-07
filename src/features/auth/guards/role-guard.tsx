"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";

import { AccessDeniedPage } from "@/features/auth/components/access-denied-page";
import { useRole } from "@/features/auth/context/role-context";
import type { Role } from "@/features/auth/types/auth.types";

interface RoleGuardProps {
  children: ReactNode;
  roles: Role[];
  fallback?: ReactNode;
  deniedTitle?: string;
  deniedDescription?: string;
}

function RoleGuard({
  children,
  roles,
  fallback,
  deniedTitle,
  deniedDescription,
}: RoleGuardProps) {
  const { role } = useRole();
  const tAccessDenied = useTranslations("auth.accessDenied");
  const tRoles = useTranslations("auth.roles");
  const isAllowed = role !== null && roles.includes(role);

  if (isAllowed) {
    return children;
  }

  if (fallback) {
    return fallback;
  }

  const requiredLabel = roles.map((requiredRole) => tRoles(requiredRole)).join(" or ");

  return (
    <AccessDeniedPage
      title={deniedTitle ?? tAccessDenied("title")}
      description={deniedDescription ?? tAccessDenied("roleRestricted")}
      requiredLabel={requiredLabel}
    />
  );
}

export { RoleGuard };
