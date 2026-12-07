"use client";

import { useMemo } from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  BriefcaseIcon,
  CalendarCheckIcon,
  Clock3Icon,
  PercentIcon,
  ShieldCheckIcon,
  UserPlusIcon,
  UsersIcon,
  XCircleIcon,
} from "lucide-react";
import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";
import { DashboardStatCard } from "@/features/dashboard/components/dashboard-stat-card";
import { RecruitmentFunnel } from "@/features/dashboard/components/recruitment-funnel";
import { DashboardSection } from "@/features/dashboard/components/dashboard-section";
import { STAGE_STYLES } from "@/features/candidates/constants/stage-display";
import { StatisticsFiltersPanel } from "@/features/statistics/components/statistics-filters-panel";
import { useCandidatesList } from "@/features/candidates/hooks/use-candidates";
import { useScopedPositions } from "@/features/positions/hooks/use-scoped-positions";
import { useStatisticsFiltersStore } from "@/features/statistics/stores/statistics-filters.store";
import {
  buildStatisticsExportRows,
  computeFilteredStatistics,
} from "@/features/statistics/utils/compute-filtered-statistics";
import {
  exportStatisticsCsv,
  exportStatisticsExcel,
} from "@/features/statistics/utils/export-statistics";
import { fadeIn } from "@/lib/motion/presets";

function StatisticsPage() {
  const t = useTranslations("statistics");
  const tStages = useTranslations("stages");
  const prefersReducedMotion = useReducedMotion();
  const filters = useStatisticsFiltersStore((state) => state.filters);
  const { candidates } = useCandidatesList();
  const positions = useScopedPositions();

  const metrics = useMemo(
    () => computeFilteredStatistics(filters, { candidates, positions }),
    [candidates, filters, positions]
  );

  const statCards = [
    {
      id: "candidates-added",
      title: t("metrics.candidatesAdded"),
      value: metrics.candidatesAdded,
      description: t("metrics.activePipeline", { count: metrics.activeCandidates }),
      icon: UserPlusIcon,
      trend: { value: t("metrics.filteredScope"), direction: "neutral" as const },
      accentClass: "bg-info/15 text-info",
    },
    {
      id: "interviews",
      title: t("metrics.interviews"),
      value: metrics.interviews,
      description: t("metrics.inInterviewStage"),
      icon: UsersIcon,
      trend: { value: t("metrics.filteredScope"), direction: "neutral" as const },
      accentClass: "bg-[#a855f7]/15 text-[#a855f7]",
    },
    {
      id: "security-passed",
      title: t("metrics.securityPassed"),
      value: metrics.securityPassed,
      description: t("metrics.securityCleared"),
      icon: ShieldCheckIcon,
      trend: { value: t("metrics.filteredScope"), direction: "neutral" as const },
      accentClass: "bg-warning/15 text-warning",
    },
    {
      id: "offers",
      title: t("metrics.offers"),
      value: metrics.offers,
      description: t("metrics.offerStage"),
      icon: BriefcaseIcon,
      trend: { value: t("metrics.filteredScope"), direction: "neutral" as const },
      accentClass: "bg-primary/15 text-primary",
    },
    {
      id: "hired",
      title: t("metrics.hired"),
      value: metrics.hired,
      description: t("metrics.successfulHires"),
      icon: CalendarCheckIcon,
      trend: { value: t("metrics.filteredScope"), direction: "neutral" as const },
      accentClass: "bg-success/15 text-success",
    },
    {
      id: "rejected",
      title: t("metrics.rejected"),
      value: metrics.rejected,
      description: t("metrics.closedOut"),
      icon: XCircleIcon,
      trend: { value: t("metrics.filteredScope"), direction: "neutral" as const },
      accentClass: "bg-destructive/15 text-destructive",
    },
    {
      id: "time-to-hire",
      title: t("metrics.timeToHire"),
      value: metrics.timeToHireDays ?? 0,
      description:
        metrics.timeToHireDays === null
          ? t("metrics.noHireData")
          : t("metrics.avgDaysToHire"),
      icon: Clock3Icon,
      trend: { value: t("metrics.filteredScope"), direction: "neutral" as const },
      accentClass: "bg-info/15 text-info",
    },
    {
      id: "pipeline-conversion",
      title: t("metrics.pipelineConversion"),
      value: metrics.pipelineConversion,
      description: t("metrics.hiredVsAdded"),
      icon: PercentIcon,
      trend: { value: `${metrics.pipelineConversion}%`, direction: "up" as const },
      accentClass: "bg-success/15 text-success",
    },
  ];

  const funnelStages = metrics.funnelStages.map((stage) => ({
    id: stage.id,
    label: tStages(stage.id as never),
    count: stage.count,
    percentage: stage.percentage,
    color: STAGE_STYLES[stage.id as keyof typeof STAGE_STYLES]?.className
      ? "#3B82F6"
      : "#3B82F6",
  }));

  const handleExport = (format: "csv" | "excel") => {
    const rows = buildStatisticsExportRows(metrics, filters);
    const stamp = new Date().toISOString().slice(0, 10);
    if (format === "csv") {
      exportStatisticsCsv(rows, `december-one-statistics-${stamp}.csv`);
      return;
    }
    exportStatisticsExcel(rows, `december-one-statistics-${stamp}.xls`);
  };

  return (
    <motion.div
      className="space-y-6"
      initial={prefersReducedMotion ? false : "initial"}
      animate={prefersReducedMotion ? undefined : "animate"}
      variants={fadeIn}
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-2xl font-bold tracking-tight text-foreground">{t("title")}</h2>
          <p className="text-sm text-muted-foreground">{t("subtitle")}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" className="rounded-xl" onClick={() => handleExport("csv")}>
            {t("export.csv")}
          </Button>
          <Button variant="outline" className="rounded-xl" onClick={() => handleExport("excel")}>
            {t("export.excel")}
          </Button>
        </div>
      </div>

      <StatisticsFiltersPanel />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {statCards.map((stat) => (
          <DashboardStatCard key={stat.id} stat={stat} />
        ))}
      </div>

      <DashboardSection title={t("funnel.title")} description={t("funnel.description")}>
        <RecruitmentFunnel
          stages={funnelStages.map((stage) => ({
            ...stage,
            color:
              stage.id === "applied"
                ? "#3B82F6"
                : stage.id === "interview"
                  ? "#A855F7"
                  : stage.id === "security_check"
                    ? "#F59E0B"
                    : stage.id === "offer"
                      ? "#FF5A1F"
                      : stage.id === "hired"
                        ? "#22C55E"
                        : "#EF4444",
          }))}
        />
      </DashboardSection>
    </motion.div>
  );
}

export { StatisticsPage };
