"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type {
  AnalyticsLabelSet,
  AnalyticsReportData,
} from "@/features/analytics/types/report.types";

interface AnalyticsMetricCardsProps {
  report: AnalyticsReportData;
  metricIds: readonly string[];
  labels: AnalyticsLabelSet;
  onSelect?: (metricId: string) => void;
}

function formatValue(value: number, unit: string): string {
  if (unit === "days" || unit === "дн.") {
    return Number.isInteger(value) ? String(value) : value.toFixed(1);
  }
  if (unit === "%") return `${value.toFixed(1)}%`;
  return new Intl.NumberFormat("uk-UA").format(Math.round(value));
}

export function AnalyticsMetricCards({
  report,
  metricIds,
  labels,
  onSelect,
}: AnalyticsMetricCardsProps) {
  const selected = new Set(metricIds.length > 0 ? metricIds : report.metrics.map((item) => item.metricId));
  const metrics = report.metrics.filter((metric) => selected.has(metric.metricId));

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {metrics.map((metric) => (
        <Card
          key={metric.metricId}
          role={onSelect ? "button" : undefined}
          tabIndex={onSelect ? 0 : undefined}
          onClick={onSelect ? () => onSelect(metric.metricId) : undefined}
          onKeyDown={
            onSelect
              ? (event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    onSelect(metric.metricId);
                  }
                }
              : undefined
          }
          className={cn(
            "rounded-2xl border-border/80 transition-colors",
            onSelect && "cursor-pointer hover:border-primary/40 hover:bg-hover"
          )}
        >
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              {labels.metric(metric.metricId)}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold tracking-tight text-foreground">
              {formatValue(metric.value, labels.unit(metric.unit))}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              {labels.unit(metric.unit) || "—"}
            </p>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
