"use client";

import {
  AlertTriangleIcon,
  CheckCircle2Icon,
  Clock3Icon,
  CopyIcon,
  RefreshCwIcon,
  XCircleIcon,
} from "lucide-react";
import { useTranslations } from "next-intl";

import { Card, CardContent } from "@/components/ui/card";
import { DashboardStatCard } from "@/features/dashboard/components/dashboard-stat-card";
import { useDataCenter } from "@/features/data-center/hooks/use-data-center";

function SynchronizationTab() {
  const t = useTranslations("dataCenter.sync");
  const { syncMetrics } = useDataCenter();

  const statCards = [
    {
      id: "recent-syncs",
      title: t("recentSyncs"),
      value: syncMetrics.recentSyncs,
      description: t("recentSyncsHint"),
      icon: RefreshCwIcon,
      trend: { value: t("last24h"), direction: "neutral" as const },
      accentClass: "bg-primary/15 text-primary",
    },
    {
      id: "pending-imports",
      title: t("pendingImports"),
      value: syncMetrics.pendingImports,
      description: t("pendingImportsHint"),
      icon: Clock3Icon,
      trend: { value: t("awaitingReview"), direction: "neutral" as const },
      accentClass: "bg-info/15 text-info",
    },
    {
      id: "duplicates",
      title: t("duplicates"),
      value: syncMetrics.duplicates,
      description: t("duplicatesHint"),
      icon: CopyIcon,
      trend: { value: t("needsMerge"), direction: "neutral" as const },
      accentClass: "bg-warning/15 text-warning",
    },
    {
      id: "errors",
      title: t("errors"),
      value: syncMetrics.errors,
      description: t("errorsHint"),
      icon: XCircleIcon,
      trend: { value: t("failedRuns"), direction: "down" as const },
      accentClass: "bg-destructive/15 text-destructive",
    },
    {
      id: "success-rate",
      title: t("successRate"),
      value: syncMetrics.successRate,
      description: t("successRateHint"),
      icon: CheckCircle2Icon,
      trend: { value: `${syncMetrics.successRate}%`, direction: "up" as const },
      accentClass: "bg-success/15 text-success",
    },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-5">
        {statCards.map((stat) => (
          <DashboardStatCard key={stat.id} stat={stat} />
        ))}
      </div>

      <Card className="border-border/80 bg-card/70">
        <CardContent className="flex items-start gap-4 p-5">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-warning/15 text-warning">
            <AlertTriangleIcon className="size-5" aria-hidden />
          </div>
          <div className="space-y-1">
            <p className="text-sm font-semibold text-foreground">{t("healthTitle")}</p>
            <p className="text-sm text-muted-foreground">{t("healthDescription")}</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export { SynchronizationTab };
