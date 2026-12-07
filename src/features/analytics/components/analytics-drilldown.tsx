"use client";

import { useMemo } from "react";
import { useTranslations } from "next-intl";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type {
  AnalyticsDrilldownItem,
  AnalyticsLabelSet,
  AnalyticsReportData,
} from "@/features/analytics/types/report.types";
import type { AnalyticsDimension } from "@/features/analytics/types/analytics.types";

interface AnalyticsDrilldownProps {
  selection: { dimension: AnalyticsDimension; key: string } | null;
  report: AnalyticsReportData;
  labels: AnalyticsLabelSet;
}

export function AnalyticsDrilldown({ selection, report, labels }: AnalyticsDrilldownProps) {
  const t = useTranslations("analyticsPage");

  const items = useMemo<AnalyticsDrilldownItem[]>(() => {
    if (!selection) return [];
    return report.metrics.flatMap((metric) =>
      metric.breakdown
        .filter(
          (entry) =>
            entry.dimension === selection.dimension &&
            (entry.key === selection.key || labels.category(entry.dimension, entry.key) === selection.key)
        )
        .map((entry) => ({
          metricId: metric.metricId,
          metricLabel: labels.metric(metric.metricId),
          dimension: entry.dimension,
          categoryLabel: labels.category(entry.dimension, entry.key),
          value: entry.value,
          unit: labels.unit(metric.unit),
        }))
    );
  }, [labels, report.metrics, selection]);

  return (
    <Card className="rounded-2xl">
      <CardHeader>
        <CardTitle className="text-base">{t("drilldown.title")}</CardTitle>
      </CardHeader>
      <CardContent>
        {items.length === 0 ? (
          <p className="rounded-xl border border-dashed border-border p-4 text-sm text-muted-foreground">
            {t("drilldown.empty")}
          </p>
        ) : (
          <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
            {items.map((item) => (
              <li
                key={`${item.metricId}-${item.categoryLabel}`}
                className="rounded-xl border border-border bg-muted/20 p-3"
              >
                <p className="text-xs text-muted-foreground">{item.metricLabel}</p>
                <p className="mt-1 text-sm font-medium">{item.categoryLabel}</p>
                <p className="mt-1 text-lg font-semibold tabular-nums">
                  {item.value} {item.unit}
                </p>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
