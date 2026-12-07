"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import {
  ExternalLinkIcon,
  SearchIcon,
  SparklesIcon,
  UsersIcon,
} from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Spinner } from "@/components/ui/spinner";
import { formatXRayDuration, formatXRayHistoryTime } from "@/features/xray/utils/format";
import {
  XRAY_SOURCE_LABELS,
  type XRaySourceId,
} from "@/features/xray/utils/sources";
import type { XRayAnalyticsSummary } from "@/features/xray/types/xray.types";
import { ROUTES } from "@/lib/constants/routes";
import { cn } from "@/lib/utils";

interface XRayAnalyticsSummaryProps {
  summary?: XRayAnalyticsSummary;
  isLoading: boolean;
  error?: Error | null;
}

function MetricTile({
  label,
  value,
  icon: Icon,
}: {
  label: string;
  value: string | number;
  icon: typeof SearchIcon;
}) {
  return (
    <div className="flex min-w-0 items-center gap-3 rounded-xl border border-border bg-secondary/40 p-4">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
        <Icon className="size-5" aria-hidden />
      </span>
      <div className="min-w-0">
        <p className="truncate text-2xl font-semibold leading-tight text-foreground">
          {value}
        </p>
        <p className="truncate text-xs text-muted-foreground">{label}</p>
      </div>
    </div>
  );
}

function XRayAnalyticsSummaryCard({
  summary,
  isLoading,
  error,
}: XRayAnalyticsSummaryProps) {
  const t = useTranslations("xray.analytics");
  const opens = (summary?.resultOpens ?? 0) + (summary?.originalOpens ?? 0);
  const sources = (summary?.topOpened ?? []).slice(0, 5);
  const maxActivity = Math.max(
    1,
    ...sources.map(
      (source) => source.searches + source.opens + source.originalOpens
    )
  );

  return (
    <Card>
      <CardHeader className="flex flex-col gap-3 border-b border-border/70 pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <CardTitle className="text-base font-semibold tracking-tight">
            {t("title")}
          </CardTitle>
          <p className="text-sm font-normal text-muted-foreground">
            {t("description")}
          </p>
        </div>
        <Link
          href={ROUTES.XRAY}
          className={cn(
            buttonVariants({ variant: "outline", size: "sm" }),
            "inline-flex min-h-10 items-center justify-center self-start sm:min-h-9"
          )}
        >
          {t("open")}
        </Link>
      </CardHeader>
      <CardContent className="space-y-5 pt-4">
        {isLoading ? (
          <div className="flex items-center gap-2 py-6 text-sm text-muted-foreground">
            <Spinner size="sm" />
            ...
          </div>
        ) : error ? (
          <p className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-foreground">
            {t("error")}
          </p>
        ) : !summary || summary.total === 0 ? (
          <p className="rounded-xl border border-dashed border-border px-4 py-6 text-sm text-muted-foreground">
            {t("noData")}
          </p>
        ) : (
          <>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <MetricTile
                label={t("searches")}
                value={summary.searches}
                icon={SearchIcon}
              />
              <MetricTile
                label={t("uniqueQueries")}
                value={summary.uniqueQueries}
                icon={SparklesIcon}
              />
              <MetricTile
                label={t("resultsFound")}
                value={summary.totalResultsFound}
                icon={UsersIcon}
              />
              <MetricTile label={t("profileOpens")} value={opens} icon={ExternalLinkIcon} />
            </div>

            <div className="flex flex-wrap gap-x-6 gap-y-2 text-xs text-muted-foreground sm:gap-y-1">
              <span>
                {t("originalOpens")}:{" "}
                <span className="font-medium text-foreground">{summary.originalOpens}</span>
              </span>
              <span>
                {t("avgResults")}:{" "}
                <span className="font-medium text-foreground">
                  {summary.avgResultsPerSearch ?? "—"}
                </span>
              </span>
              <span>
                {t("avgDuration")}:{" "}
                <span className="font-medium text-foreground">
                  {summary.avgDurationMs === null
                    ? "—"
                    : formatXRayDuration(summary.avgDurationMs)}
                </span>
              </span>
              {summary.lastEventAt ? (
                <span>
                  {t("lastActivity", {
                    date: formatXRayHistoryTime(summary.lastEventAt),
                  })}
                </span>
              ) : null}
            </div>

            {sources.length > 0 ? (
              <div className="space-y-2">
                <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  {t("bySource")}
                </p>
                <ul className="space-y-2">
                  {sources.map((source) => {
                    const sourceActivity =
                      source.searches + source.opens + source.originalOpens;
                    const label =
                      XRAY_SOURCE_LABELS[source.sourceId as XRaySourceId] ??
                      source.sourceId;
                    return (
                      <li key={source.sourceId} className="space-y-1">
                        <div className="flex items-center justify-between gap-3 text-xs">
                          <span className="min-w-0 truncate text-foreground">{label}</span>
                          <span className="shrink-0 text-muted-foreground">
                            {source.searches} / {source.opens + source.originalOpens}
                          </span>
                        </div>
                        <div className="h-1.5 overflow-hidden rounded-full bg-secondary">
                          <div
                            className="h-full rounded-full bg-primary"
                            style={{ width: `${(sourceActivity / maxActivity) * 100}%` }}
                          />
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ) : null}
          </>
        )}
      </CardContent>
    </Card>
  );
}

export { XRayAnalyticsSummaryCard };
