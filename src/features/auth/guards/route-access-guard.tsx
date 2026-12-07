"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";

import type { RouteAccessRule } from "@/features/auth/constants/route-access";
import { PermissionGuard } from "@/features/auth/guards/permission-guard";
import { getRouteAccessRule } from "@/features/auth/utils/route-access";
import { PAGE_TITLE_KEYS, type PageTitleKey } from "@/config/navigation";

interface RouteAccessGuardProps {
  children: ReactNode;
}

function getRouteLabel(
  rule: RouteAccessRule,
  tNavigation: (key: PageTitleKey) => string
): string {
  const basePath = rule.path.replace(/\/\*$/, "");
  const titleKey = PAGE_TITLE_KEYS[basePath];

  if (titleKey) {
    return tNavigation(titleKey);
  }

  return rule.label;
}

function RouteAccessGuard({ children }: RouteAccessGuardProps) {
  const pathname = usePathname();
  const rule = getRouteAccessRule(pathname);
  const tAccessDenied = useTranslations("auth.accessDenied");
  const tNavigation = useTranslations("navigation");

  if (!rule || !rule.permissions?.length) {
    return children;
  }

  const routeLabel = getRouteLabel(rule, (key) => tNavigation(key));

  return (
    <PermissionGuard
      permissions={rule.permissions}
      mode={rule.permissionsMode}
      deniedTitle={tAccessDenied("routeRestricted", { label: routeLabel })}
      deniedDescription={tAccessDenied("permissionRestricted", {
        label: routeLabel.toLowerCase(),
      })}
    >
      {children}
    </PermissionGuard>
  );
}

export { RouteAccessGuard };
