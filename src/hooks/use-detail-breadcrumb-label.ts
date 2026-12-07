"use client";

import { useEffect } from "react";

import { useBreadcrumbLabelsStore } from "@/stores/breadcrumb-labels.store";

function useDetailBreadcrumbLabel(pathname: string, label: string | null | undefined): void {
  const setLabel = useBreadcrumbLabelsStore((state) => state.setLabel);
  const clearLabel = useBreadcrumbLabelsStore((state) => state.clearLabel);

  useEffect(() => {
    if (!label?.trim()) {
      return;
    }

    setLabel(pathname, label.trim());

    return () => {
      clearLabel(pathname);
    };
  }, [clearLabel, label, pathname, setLabel]);
}

export { useDetailBreadcrumbLabel };
