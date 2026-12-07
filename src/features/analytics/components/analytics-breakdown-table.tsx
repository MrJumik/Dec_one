"use client";

import { useMemo } from "react";
import { BarChart3Icon } from "lucide-react";
import { useTranslations } from "next-intl";

import {
  DataTable,
  DataTableCell,
  DataTableHead,
  DataTableHeader,
  DataTableRow,
  Table,
  TableBody,
} from "@/components/shared/data-table";
import type { AnalyticsDimension } from "@/features/analytics/types/analytics.types";
import type {
  AnalyticsLabelSet,
  AnalyticsReportData,
} from "@/features/analytics/types/report.types";

interface AnalyticsBreakdownTableProps {
  report: AnalyticsReportData;
  metricIds: readonly string[];
  columnOrder: readonly AnalyticsDimension[];
  isLoading?: boolean;
  labels: AnalyticsLabelSet;
  onSelect?: (dimension: AnalyticsDimension, key: string) => void;
}

interface BreakdownRow {
  metricId: string;
  dimension: AnalyticsDimension;
  key: string;
  value: number;
}

export function AnalyticsBreakdownTable({
  report,
  metricIds,
  columnOrder,
  isLoading,
  labels,
  onSelect,
}: AnalyticsBreakdownTableProps) {
  const t = useTranslations("analyticsPage");

  const rows = useMemo<BreakdownRow[]>(() => {
    const selected = new Set(
      metricIds.length > 0 ? metricIds : report.metrics.map((metric) => metric.metricId)
    );
    const result = report.metrics
      .filter((metric) => selected.has(metric.metricId))
      .flatMap((metric) =>
        metric.breakdown.map((entry) => ({
          metricId: metric.metricId,
          dimension: entry.dimension,
          key: entry.key,
          value: entry.value,
        }))
      );

    return result.sort((left, right) => {
      const leftOrder = columnOrder.indexOf(left.dimension);
      const rightOrder = columnOrder.indexOf(right.dimension);
      if (leftOrder !== rightOrder) return leftOrder - rightOrder;
      if (left.metricId !== right.metricId) return left.metricId.localeCompare(right.metricId);
      return right.value - left.value;
    });
  }, [columnOrder, metricIds, report.metrics]);

  return (
    <DataTable
      isLoading={isLoading}
      skeletonRows={6}
      empty={{
        icon: BarChart3Icon,
        title: t("empty"),
        description: t("breakdown.title"),
      }}
      className="overflow-x-auto"
    >
      <Table>
        <DataTableHeader>
          <DataTableRow>
            <DataTableHead>{t("table.metric")}</DataTableHead>
            <DataTableHead>{t("breakdown.dimension")}</DataTableHead>
            <DataTableHead>{t("table.category")}</DataTableHead>
            <DataTableHead className="text-right">{t("table.value")}</DataTableHead>
          </DataTableRow>
        </DataTableHeader>
        <TableBody>
          {rows.map((row, index) => {
            const metric = report.metrics.find((item) => item.metricId === row.metricId);
            const key = `${row.metricId}-${row.dimension}-${row.key}-${index}`;
            return (
              <DataTableRow
                key={key}
                className={onSelect ? "cursor-pointer" : undefined}
                onClick={onSelect ? () => onSelect(row.dimension, row.key) : undefined}
              >
                <DataTableCell className="font-medium">{labels.metric(row.metricId)}</DataTableCell>
                <DataTableCell>{labels.dimension(row.dimension)}</DataTableCell>
                <DataTableCell>{labels.category(row.dimension, row.key)}</DataTableCell>
                <DataTableCell className="text-right tabular-nums">
                  {row.value}
                  {metric ? ` ${labels.unit(metric.unit)}` : ""}
                </DataTableCell>
              </DataTableRow>
            );
          })}
        </TableBody>
      </Table>
    </DataTable>
  );
}
