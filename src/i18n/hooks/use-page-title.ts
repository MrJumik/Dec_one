"use client";

import { useMemo } from "react";
import { useTranslations } from "next-intl";

import { PAGE_TITLE_KEYS, type PageTitleKey } from "@/config/navigation";
import { useBreadcrumbLabelsStore } from "@/stores/breadcrumb-labels.store";

function formatSegment(segment: string, t: (key: string) => string): string {
  const normalized = segment.toLowerCase();

  if (normalized in PAGE_TITLE_KEYS) {
    return t(normalized as PageTitleKey);
  }

  return segment
    .split("-")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

export function usePageTitle(pathname: string): string {
  const t = useTranslations("navigation");
  const tCommon = useTranslations("common.empty");
  const detailLabel = useBreadcrumbLabelsStore((state) => state.labels[pathname]);

  return useMemo(() => {
    if (detailLabel) {
      return detailLabel;
    }

    const directKey = PAGE_TITLE_KEYS[pathname];
    if (directKey) {
      return t(directKey);
    }

    const segment = pathname.split("/").pop() ?? "";
    if (!segment) {
      return tCommon("page");
    }

    return formatSegment(segment, (key) => t(key as PageTitleKey));
  }, [detailLabel, pathname, t, tCommon]);
}

export function useBreadcrumbs(pathname: string) {
  const t = useTranslations("navigation");
  const tCommon = useTranslations("common.empty");
  const labels = useBreadcrumbLabelsStore((state) => state.labels);

  return useMemo(() => {
    if (pathname === "/dashboard") {
      return [{ label: t("dashboard") }];
    }

    const segments = pathname.split("/").filter(Boolean);
    const crumbs: { label: string; href?: string }[] = [];
    let path = "";

    for (const segment of segments) {
      path += `/${segment}`;
      const titleKey = PAGE_TITLE_KEYS[path];
      const isLast = segment === segments[segments.length - 1];
      const detailLabel = isLast ? labels[path] : undefined;
      const label = detailLabel
        ? detailLabel
        : titleKey
          ? t(titleKey)
          : formatSegment(segment, (key) => t(key as PageTitleKey));

      crumbs.push({
        label: label || tCommon("page"),
        href: isLast ? undefined : path,
      });
    }

    return crumbs;
  }, [labels, pathname, t, tCommon]);
}
