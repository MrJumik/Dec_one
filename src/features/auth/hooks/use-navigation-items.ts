"use client";

import { useMemo } from "react";
import { useTranslations } from "next-intl";

import { NAV_ITEMS, type NavItem, type NavTitleKey } from "@/config/navigation";
import { usePermissions } from "@/features/auth/context/permission-context";

export interface TranslatedNavItem extends Omit<NavItem, "titleKey"> {
  title: string;
}

function useNavigationItems(): TranslatedNavItem[] {
  const { hasPermission, role } = usePermissions();
  const t = useTranslations("navigation");

  return useMemo(() => {
    if (!role) {
      return [];
    }

    return NAV_ITEMS.filter((item) => {
      if (item.permission && !hasPermission(item.permission)) {
        return false;
      }

      return true;
    }).map((item) => ({
      ...item,
      title: t(item.titleKey as NavTitleKey),
    }));
  }, [hasPermission, role, t]);
}

export { useNavigationItems };
