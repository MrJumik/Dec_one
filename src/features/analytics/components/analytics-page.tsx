"use client";

import { useMemo, useState } from "react";
import { DownloadIcon, FileBarChartIcon, FileTextIcon, RefreshCwIcon } from "lucide-react";
import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import { usePermission } from "@/features/auth/context/permission-context";
import { AnalyticsBreakdownTable } from "@/features/analytics/components/analytics-breakdown-table";
import { AnalyticsCharts } from "@/features/analytics/components/analytics-charts";
import { AnalyticsDrilldown } from "@/features/analytics/components/analytics-drilldown";
import { AnalyticsFiltersPanel } from "@/features/analytics/components/analytics-filters-panel";
import { AnalyticsMetricCards } from "@/features/analytics/components/analytics-metric-cards";
import { AnalyticsReportBuilder } from "@/features/analytics/components/analytics-report-builder";
import {
  DEFAULT_ANALYTICS_FILTERS,
  DEFAULT_ANALYTICS_TEMPLATE_CONFIG,
  DEFAULT_ANALYTICS_VIEW_MODE,
} from "@/features/analytics/constants/analytics-report-defaults";
import { useAnalyticsLabels } from "@/features/analytics/hooks/use-analytics-labels";
import { useAnalyticsOptions } from "@/features/analytics/hooks/use-analytics-options";
import { useAnalyticsReport } from "@/features/analytics/hooks/use-analytics-report";
import { useAnalyticsTemplates } from "@/features/analytics/hooks/use-analytics-templates";
import {
  buildAnalyticsExportRows,
  exportAnalyticsCsv,
  exportAnalyticsXlsx,
  printAnalyticsReport,
} from "@/features/analytics/utils/analytics-export";
import { resolveAnalyticsPeriod } from "@/features/analytics/utils/analytics-period";
import type { AnalyticsQuery } from "@/features/analytics/types/analytics.types";
import type {
  AnalyticsChartType,
  AnalyticsFilterState,
  AnalyticsReportData,
  AnalyticsTemplate,
  AnalyticsTemplateConfig,
  AnalyticsViewMode,
} from "@/features/analytics/types/report.types";

function optionalFilter(value: string): string | undefined {
  return value && value !== "all" ? value : undefined;
}

function normalizeTemplateConfig(
  value: Partial<AnalyticsTemplateConfig> | undefined
): AnalyticsTemplateConfig {
  return {
    ...DEFAULT_ANALYTICS_TEMPLATE_CONFIG,
    ...value,
    metricIds: value?.metricIds ?? [],
    columnOrder: value?.columnOrder?.length
      ? value.columnOrder
      : DEFAULT_ANALYTICS_TEMPLATE_CONFIG.columnOrder,
    filters: { ...DEFAULT_ANALYTICS_FILTERS, ...(value?.filters ?? {}) },
  };
}

function AnalyticsPage() {
  const t = useTranslations("analyticsPage");
  const canExport = usePermission("export_reports");
  const canCreateTemplate = usePermission("create_report_templates");
  const canEditTemplate = usePermission("edit_report_templates");
  const canDeleteTemplate = usePermission("delete_report_templates");

  const [filters, setFilters] = useState<AnalyticsFilterState>({ ...DEFAULT_ANALYTICS_FILTERS });
  const [view, setView] = useState<AnalyticsViewMode>(DEFAULT_ANALYTICS_VIEW_MODE);
  const [templateConfig, setTemplateConfig] = useState<AnalyticsTemplateConfig>({
    ...DEFAULT_ANALYTICS_TEMPLATE_CONFIG,
  });
  const [currentTemplate, setCurrentTemplate] = useState<AnalyticsTemplate | null>(null);
  const [builderOpen, setBuilderOpen] = useState(false);
  const [selection, setSelection] = useState<{ dimension: AnalyticsTemplateConfig["grouping"]; key: string } | null>(null);

  const query = useMemo<AnalyticsQuery>(() => {
    const period = resolveAnalyticsPeriod({
      preset: filters.preset,
      date: filters.date || undefined,
      from: filters.from || undefined,
      to: filters.to || undefined,
      monthCount: filters.monthCount,
    });

    return {
      ...period,
      recruiterId: optionalFilter(filters.recruiterId),
      departmentId: optionalFilter(filters.departmentId),
      vacancyId: optionalFilter(filters.vacancyId),
      sourceId: optionalFilter(filters.sourceId),
      seniorityId: optionalFilter(filters.seniorityId),
      base: optionalFilter(filters.base),
    };
  }, [filters]);

  const { report, isLoading, isFetching, error, refetch } = useAnalyticsReport(query);
  const { options } = useAnalyticsOptions();
  const labels = useAnalyticsLabels(options);
  const templatesController = useAnalyticsTemplates();

  const chartTypeLabels = useMemo<Record<AnalyticsChartType, string>>(
    () => ({
      bar: t("chart.bar"),
      pie: t("chart.pie"),
      line: t("chart.line"),
    }),
    [t]
  );

  const effectiveMetricIds = useMemo(
    () =>
      templateConfig.metricIds.length > 0
        ? templateConfig.metricIds
        : (report?.metrics.map((metric) => metric.metricId) ?? []),
    [report?.metrics, templateConfig.metricIds]
  );

  const emptyReport = useMemo<AnalyticsReportData>(
    () => ({ metrics: [], dimensions: [], query }),
    [query]
  );
  const activeReport = report ?? emptyReport;

  const metricOptions = useMemo(
    () =>
      activeReport.metrics.map((metric) => ({
        metricId: metric.metricId,
        label: labels.metric(metric.metricId),
      })),
    [activeReport.metrics, labels]
  );

  const applyConfig = (config: AnalyticsTemplateConfig) => {
    setTemplateConfig(config);
    if (config.filters) setFilters({ ...config.filters });
  };

  const handleSelectTemplate = (template: AnalyticsTemplate | null) => {
    setCurrentTemplate(template);
    if (!template) {
      setTemplateConfig({ ...DEFAULT_ANALYTICS_TEMPLATE_CONFIG });
      setFilters({ ...DEFAULT_ANALYTICS_FILTERS });
      return;
    }
    const config = normalizeTemplateConfig(template.config);
    setTemplateConfig(config);
    setFilters({ ...config.filters });
  };

  const handleSaveTemplate = (input: {
    name: string;
    config: AnalyticsTemplateConfig;
    visibility: AnalyticsTemplate["visibility"];
  }) => {
    const payload = {
      name: input.name,
      config: { ...input.config, filters },
      visibility: input.visibility,
    };

    if (currentTemplate) {
      templatesController.updateMutation.mutate(
        { id: currentTemplate.id, input: payload },
        { onSuccess: (saved) => setCurrentTemplate(saved) }
      );
      return;
    }

    templatesController.createMutation.mutate(payload, {
      onSuccess: (saved) => {
        setCurrentTemplate(saved);
        setBuilderOpen(false);
      },
    });
  };

  const handleDeleteTemplate = (id: string) => {
    templatesController.deleteMutation.mutate(id, {
      onSuccess: () => {
        if (currentTemplate?.id === id) handleSelectTemplate(null);
      },
    });
  };

  const handleExport = (format: "csv" | "excel" | "pdf") => {
    if (!report) return;
    const rows = buildAnalyticsExportRows(
      report,
      effectiveMetricIds,
      labels,
      templateConfig.columnOrder
    );
    const stamp = new Date().toISOString().slice(0, 10);

    if (format === "csv") {
      exportAnalyticsCsv(rows, `december-one-analytics-${stamp}.csv`);
      return;
    }
    if (format === "excel") {
      exportAnalyticsXlsx(rows, report, `december-one-analytics-${stamp}.xlsx`);
      return;
    }

    const maxValue = rows.reduce((max, row) => Math.max(max, row.value), 0);
    printAnalyticsReport({
      title: t("title"),
      subtitle: t("subtitle"),
      rows,
      maxValue,
    });
  };

  if (error) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-bold">{t("title")}</h1>
        <div className="rounded-2xl border border-destructive/30 bg-destructive/5 p-6 text-sm text-destructive">
          <p>{t("error")}</p>
          <Button
            type="button"
            variant="outline"
            className="mt-3 rounded-xl"
            onClick={() => void refetch()}
          >
            <RefreshCwIcon className="size-4" />
            {t("error")}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-2xl font-bold tracking-tight text-foreground">{t("title")}</h2>
          <p className="text-sm text-muted-foreground">{t("subtitle")}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            className="rounded-xl"
            onClick={() => setBuilderOpen(true)}
          >
            <FileBarChartIcon className="size-4" />
            {t("report.title")}
          </Button>
          {canExport ? (
            <DropdownMenu>
              <DropdownMenuTrigger
                render={<Button variant="outline" className="rounded-xl" disabled={!report} />}
              >
                <DownloadIcon className="size-4" />
                {t("export.csv")}
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => handleExport("csv")}>
                  {t("export.csv")}
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => handleExport("excel")}>
                  {t("export.excel")}
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => handleExport("pdf")}>
                  <FileTextIcon className="size-4" />
                  {t("export.pdf")}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : null}
        </div>
      </div>

      <AnalyticsFiltersPanel
        value={filters}
        onChange={setFilters}
        options={options}
      />

      <Tabs
        value={view}
        onValueChange={(value) => setView(value as AnalyticsViewMode)}
        className="space-y-4"
      >
        <TabsList className="h-10 w-full justify-start overflow-x-auto bg-muted/60 p-1 sm:w-auto">
          <TabsTrigger value="visual" className="rounded-md px-4">
            {t("view.visual")}
          </TabsTrigger>
          <TabsTrigger value="table" className="rounded-md px-4">
            {t("view.table")}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="visual" className="mt-0 space-y-4">
          <h3 className="text-sm font-semibold text-foreground">{t("metrics.title")}</h3>
          <AnalyticsMetricCards
            report={activeReport}
            metricIds={effectiveMetricIds}
            labels={labels}
            onSelect={(metricId) => setTemplateConfig((current) => ({
              ...current,
              metricIds: [metricId],
            }))}
          />
          <AnalyticsCharts
            report={activeReport}
            metricIds={effectiveMetricIds}
            grouping={templateConfig.grouping}
            chartType={templateConfig.chartType}
            onGroupingChange={(grouping) =>
              setTemplateConfig((current) => ({ ...current, grouping }))
            }
            onChartTypeChange={(chartType: AnalyticsChartType) =>
              setTemplateConfig((current) => ({ ...current, chartType }))
            }
            labels={labels}
            chartTypeLabels={chartTypeLabels}
            dimensionLabel={t("breakdown.title")}
            onSelect={(dimension, key) => setSelection({ dimension, key })}
          />
          <AnalyticsDrilldown selection={selection} report={activeReport} labels={labels} />
        </TabsContent>

        <TabsContent value="table" className="mt-0 space-y-4">
          <h3 className="text-sm font-semibold text-foreground">{t("metrics.title")}</h3>
          <AnalyticsMetricCards
            report={activeReport}
            metricIds={effectiveMetricIds}
            labels={labels}
          />
          <div className="space-y-2">
            <h3 className="text-sm font-semibold text-foreground">{t("breakdown.title")}</h3>
            <AnalyticsBreakdownTable
              report={activeReport}
              metricIds={effectiveMetricIds}
              columnOrder={templateConfig.columnOrder}
              isLoading={isLoading || isFetching}
              labels={labels}
              onSelect={(dimension, key) => setSelection({ dimension, key })}
            />
          </div>
          <AnalyticsDrilldown selection={selection} report={activeReport} labels={labels} />
        </TabsContent>
      </Tabs>

      {isLoading ? <p className="text-sm text-muted-foreground">{t("loading")}</p> : null}

      <AnalyticsReportBuilder
        open={builderOpen}
        onOpenChange={setBuilderOpen}
        templates={templatesController.templates}
        currentTemplate={currentTemplate}
        config={templateConfig}
        filters={filters}
        metrics={metricOptions}
        canSave={Boolean(currentTemplate ? canEditTemplate : canCreateTemplate)}
        canDelete={canDeleteTemplate}
        labels={labels}
        chartTypeLabels={chartTypeLabels}
        onApplyConfig={applyConfig}
        onSelectTemplate={handleSelectTemplate}
        onSave={handleSaveTemplate}
        onDelete={handleDeleteTemplate}
        isSaving={
          templatesController.createMutation.isPending || templatesController.updateMutation.isPending
        }
      />
    </div>
  );
}

export { AnalyticsPage };
