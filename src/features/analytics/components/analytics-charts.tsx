"use client";

import { useMemo } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ANALYTICS_DIMENSIONS } from "@/features/analytics/constants/analytics-report-defaults";
import type {
  AnalyticsChartType,
  AnalyticsLabelSet,
  AnalyticsReportData,
} from "@/features/analytics/types/report.types";
import type { AnalyticsDimension } from "@/features/analytics/types/analytics.types";

interface AnalyticsChartsProps {
  report: AnalyticsReportData;
  metricIds: readonly string[];
  grouping: AnalyticsDimension;
  chartType: AnalyticsChartType;
  onGroupingChange: (dimension: AnalyticsDimension) => void;
  onChartTypeChange: (chartType: AnalyticsChartType) => void;
  labels: AnalyticsLabelSet;
  chartTypeLabels: Record<AnalyticsChartType, string>;
  dimensionLabel: string;
  onSelect?: (dimension: AnalyticsDimension, key: string) => void;
}

const COLORS = ["#3B82F6", "#A855F7", "#F59E0B", "#22C55E", "#EF4444", "#06B6D4", "#8B5CF6"];

interface ChartRow extends Record<string, string | number> {
  name: string;
}

export function AnalyticsCharts({
  report,
  metricIds,
  grouping,
  chartType,
  onGroupingChange,
  onChartTypeChange,
  labels,
  chartTypeLabels,
  dimensionLabel,
  onSelect,
}: AnalyticsChartsProps) {
  const selected = useMemo(() => {
    const ids = metricIds.length > 0 ? metricIds : report.metrics.map((metric) => metric.metricId);
    return report.metrics.filter((metric) => ids.includes(metric.metricId));
  }, [metricIds, report.metrics]);

  const effectiveDimension = useMemo<AnalyticsDimension>(() => {
    const hasGrouping = selected.some((metric) =>
      metric.breakdown.some((entry) => entry.dimension === grouping)
    );
    if (hasGrouping) return grouping;
    for (const metric of selected) {
      if (metric.breakdown.length > 0) return metric.breakdown[0]?.dimension ?? grouping;
    }
    return grouping;
  }, [grouping, selected]);

  const chartData = useMemo<ChartRow[]>(() => {
    const categories = new Map<string, ChartRow>();
    for (const metric of selected) {
      for (const entry of metric.breakdown) {
        if (entry.dimension !== effectiveDimension) continue;
        const name = labels.category(entry.dimension, entry.key);
        const row = categories.get(name) ?? { name };
        row[metric.metricId] = entry.value;
        categories.set(name, row);
      }
    }
    return [...categories.values()].sort((left, right) => left.name.localeCompare(right.name));
  }, [effectiveDimension, labels, selected]);

  const pieData = useMemo(() => {
    const metric = selected[0];
    if (!metric) return [];
    return metric.breakdown
      .filter((entry) => entry.dimension === effectiveDimension)
      .map((entry) => ({
        name: labels.category(entry.dimension, entry.key),
        value: entry.value,
        key: entry.key,
      }));
  }, [effectiveDimension, labels, selected]);

  const handleClick = (entry: unknown) => {
    if (!onSelect || typeof entry !== "object" || entry === null) return;
    const record = entry as { payload?: { name?: string; key?: string } };
    const name = record.payload?.name ?? record.payload?.key;
    if (!name) return;
    const matching = pieData.find((item) => item.name === name);
    onSelect(effectiveDimension, matching?.key ?? name);
  };

  return (
    <Card className="rounded-2xl">
      <CardHeader className="gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <CardTitle className="text-base">{dimensionLabel}</CardTitle>
          <CardDescription>
            {labels.dimension(effectiveDimension)} · {labels.metric(selected[0]?.metricId ?? "")}
          </CardDescription>
        </div>
        <div className="flex flex-wrap gap-2">
          <Select
            value={effectiveDimension}
            onValueChange={(value) => {
              if (value) onGroupingChange(value as AnalyticsDimension);
            }}
          >
            <SelectTrigger className="h-9 rounded-xl" aria-label={dimensionLabel}>
              <SelectValue>{labels.dimension(effectiveDimension)}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              {ANALYTICS_DIMENSIONS.map((dimension) => (
                <SelectItem key={dimension} value={dimension}>
                  {labels.dimension(dimension)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select
            value={chartType}
            onValueChange={(value) => {
              if (value) onChartTypeChange(value as AnalyticsChartType);
            }}
          >
            <SelectTrigger className="h-9 rounded-xl" aria-label={chartTypeLabels[chartType]}>
              <SelectValue>{chartTypeLabels[chartType]}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              {(Object.keys(chartTypeLabels) as AnalyticsChartType[]).map((type) => (
                <SelectItem key={type} value={type}>
                  {chartTypeLabels[type]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </CardHeader>
      <CardContent>
        {chartData.length === 0 ? (
          <p className="rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
            {dimensionLabel}
          </p>
        ) : (
          <div className="h-[320px] w-full" role="img" aria-label={dimensionLabel}>
            <ResponsiveContainer width="100%" height="100%">
              {chartType === "pie" ? (
                <PieChart>
                  <Pie
                    data={pieData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    outerRadius="75%"
                    onClick={handleClick}
                  >
                    {pieData.map((entry, index) => (
                      <Cell key={`${entry.name}-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              ) : chartType === "line" ? (
                <LineChart data={chartData} onClick={handleClick}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} interval={0} angle={-15} textAnchor="end" height={60} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Legend />
                  {selected.map((metric, index) => (
                    <Line
                      key={metric.metricId}
                      type="monotone"
                      dataKey={metric.metricId}
                      name={labels.metric(metric.metricId)}
                      stroke={COLORS[index % COLORS.length]}
                      strokeWidth={2}
                    />
                  ))}
                </LineChart>
              ) : (
                <BarChart data={chartData} onClick={handleClick}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} interval={0} angle={-15} textAnchor="end" height={60} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Legend />
                  {selected.map((metric, index) => (
                    <Bar
                      key={metric.metricId}
                      dataKey={metric.metricId}
                      name={labels.metric(metric.metricId)}
                      fill={COLORS[index % COLORS.length]}
                      radius={[6, 6, 0, 0]}
                    />
                  ))}
                </BarChart>
              )}
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
