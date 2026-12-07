"use client";

import { useMemo } from "react";
import { useTranslations } from "next-intl";

import { ANALYTICS_METRIC_DEFINITIONS } from "@/features/analytics/utils/compute-analytics";
import type { AnalyticsDimension } from "@/features/analytics/types/analytics.types";
import type {
  AnalyticsLabelSet,
  AnalyticsLabeledOption,
  AnalyticsOptionsData,
} from "@/features/analytics/types/report.types";
import type { AnalyticsValueType } from "@/features/analytics/types/analytics.types";

function labelFromOptions(options: readonly AnalyticsLabeledOption[], id: string): string {
  return options.find((option) => option.id === id)?.label ?? id;
}

function toMessageKey(id: string): string {
  return id.replace(/_([a-z])/g, (_match, letter: string) => letter.toUpperCase());
}

export function useAnalyticsLabels(options: AnalyticsOptionsData) {
  const t = useTranslations();
  const tPage = useTranslations("analyticsPage");

  return useMemo<AnalyticsLabelSet>(() => {
    const metricLabels = new Map(
      ANALYTICS_METRIC_DEFINITIONS.map((definition) => [definition.id, definition.labelKey])
    );

    const translateOrFallback = (key: string, fallback: string): string =>
      t.has(key as never) ? t(key as never) : fallback;

    const metric = (metricId: string): string => {
      const key = metricLabels.get(metricId);
      return key ? t(key as never) : metricId;
    };

    const dimension = (value: AnalyticsDimension | string): string => {
      switch (value) {
        case "recruiter":
          return t("analytics.groups.recruiters");
        case "department":
          return tPage("filters.department");
        case "vacancy":
          return tPage("filters.vacancy");
        case "source":
          return tPage("filters.source");
        case "seniority":
          return tPage("filters.seniority");
        case "base":
          return t("candidateBases.title");
        case "stage":
          return t("statistics.funnel.title");
        case "reason":
          return t("analytics.groups.rejections");
        default:
          return value;
      }
    };

    const stageLabel = (value: string): string =>
      translateOrFallback(`stages.${value}`, value);

    const category = (dimensionKey: string, key: string): string => {
      switch (dimensionKey) {
        case "seniority":
          return translateOrFallback(`analytics.seniority.${key}`, key);
        case "source":
          return translateOrFallback(`analytics.sources.${toMessageKey(key)}`, key);
        case "reason":
          return translateOrFallback(`analytics.rejectionReasons.${toMessageKey(key)}`, key);
        case "department":
          return options.departments.length
            ? labelFromOptions(options.departments, key)
            : translateOrFallback(`analytics.departments.${key}`, key);
        case "recruiter":
          return labelFromOptions(options.recruiters, key);
        case "vacancy":
          return labelFromOptions(options.vacancies, key);
        case "stage":
          return key.includes("->")
            ? key
                .split("->")
                .map((part) => stageLabel(part.trim()))
                .join(" → ")
            : stageLabel(key);
        case "base":
          return translateOrFallback(`candidateBases.names.${key}`, key);
        default:
          return key;
      }
    };

    const unit = (value: AnalyticsValueType): string => {
      switch (value) {
        case "percent":
          return "%";
        case "days":
          return "дн.";
        default:
          return "";
      }
    };

    return { metric, dimension, category, unit };
  }, [options, t, tPage]);
}
