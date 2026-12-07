"use client";

import { useTranslations } from "next-intl";
import { FilterIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { DEFAULT_ANALYTICS_FILTERS } from "@/features/analytics/constants/analytics-report-defaults";
import type {
  AnalyticsFilterState,
  AnalyticsOptionsData,
} from "@/features/analytics/types/report.types";
import { CANDIDATE_BASE_IDS } from "@/features/candidates/constants/candidate-bases";
import type { AnalyticsPeriodPreset } from "@/features/analytics/utils/analytics-period";

interface AnalyticsFiltersPanelProps {
  value: AnalyticsFilterState;
  onChange: (value: AnalyticsFilterState) => void;
  options: AnalyticsOptionsData;
}

const PRESETS: readonly AnalyticsPeriodPreset[] = [
  "day",
  "range",
  "month",
  "months",
  "quarter",
  "year",
  "custom",
];

export function AnalyticsFiltersPanel({ value, onChange, options }: AnalyticsFiltersPanelProps) {
  const t = useTranslations("analyticsPage");
  const tGlobal = useTranslations();
  const patch = (partial: Partial<AnalyticsFilterState>) => onChange({ ...value, ...partial });

  return (
    <section className="space-y-4 rounded-2xl border border-border bg-card p-4" aria-label={t("filters.title")}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <FilterIcon className="size-4 text-muted-foreground" aria-hidden="true" />
          <h3 className="text-sm font-semibold text-foreground">{t("filters.title")}</h3>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="rounded-xl"
          onClick={() => onChange({ ...DEFAULT_ANALYTICS_FILTERS })}
        >
          {t("filters.reset")}
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="space-y-2">
          <Label>{t("filters.period")}</Label>
          <Select
            value={value.preset}
            onValueChange={(next) => {
              if (next) patch({ preset: next as AnalyticsPeriodPreset });
            }}
          >
            <SelectTrigger className="rounded-xl">
              <SelectValue>{t(`presets.${value.preset}`)}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              {PRESETS.map((preset) => (
                <SelectItem key={preset} value={preset}>
                  {t(`presets.${preset}`)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <FilterSelect
          label={t("filters.recruiter")}
          value={value.recruiterId}
          options={options.recruiters}
          allLabel={t("filters.all")}
          onChange={(recruiterId) => patch({ recruiterId })}
        />
        <FilterSelect
          label={t("filters.department")}
          value={value.departmentId}
          options={options.departments}
          allLabel={t("filters.all")}
          onChange={(departmentId) => patch({ departmentId })}
        />
        <FilterSelect
          label={t("filters.vacancy")}
          value={value.vacancyId}
          options={options.vacancies}
          allLabel={t("filters.all")}
          onChange={(vacancyId) => patch({ vacancyId })}
        />
        <FilterSelect
          label={t("filters.source")}
          value={value.sourceId}
          options={options.sources}
          allLabel={t("filters.all")}
          onChange={(sourceId) => patch({ sourceId })}
        />
        <FilterSelect
          label={t("filters.seniority")}
          value={value.seniorityId}
          options={options.seniorities}
          allLabel={t("filters.all")}
          onChange={(seniorityId) => patch({ seniorityId })}
        />
        <FilterSelect
          label={tGlobal("candidateBases.title")}
          value={value.base}
          options={CANDIDATE_BASE_IDS.map((id) => ({
            id,
            label: tGlobal(`candidateBases.names.${id}` as never),
          }))}
          allLabel={t("filters.all")}
          onChange={(base) => patch({ base })}
        />

        {value.preset === "day" ? (
          <div className="space-y-2">
            <Label htmlFor="analytics-date">{t("period.from")}</Label>
            <Input
              id="analytics-date"
              type="date"
              value={value.date}
              onChange={(event) => patch({ date: event.target.value })}
              className="rounded-xl"
            />
          </div>
        ) : null}

        {value.preset === "range" || value.preset === "custom" ? (
          <>
            <div className="space-y-2">
              <Label htmlFor="analytics-from">{t("period.from")}</Label>
              <Input
                id="analytics-from"
                type="date"
                value={value.from}
                onChange={(event) => patch({ from: event.target.value })}
                className="rounded-xl"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="analytics-to">{t("period.to")}</Label>
              <Input
                id="analytics-to"
                type="date"
                value={value.to}
                onChange={(event) => patch({ to: event.target.value })}
                className="rounded-xl"
              />
            </div>
          </>
        ) : null}

        {value.preset === "months" ? (
          <div className="space-y-2">
            <Label htmlFor="analytics-months">{t("period.months")}</Label>
            <Input
              id="analytics-months"
              type="number"
              min={1}
              max={24}
              value={value.monthCount}
              onChange={(event) => patch({ monthCount: Number(event.target.value) || 1 })}
              className="rounded-xl"
            />
          </div>
        ) : null}
      </div>
    </section>
  );
}

interface FilterSelectProps {
  label: string;
  value: string;
  options: readonly { id: string; label: string }[];
  allLabel: string;
  onChange: (value: string) => void;
}

function FilterSelect({ label, value, options, allLabel, onChange }: FilterSelectProps) {
  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      <Select
        value={value}
        onValueChange={(next) => {
          if (next) onChange(next);
        }}
      >
        <SelectTrigger className="rounded-xl">
          <SelectValue>
            {value === "all"
              ? allLabel
              : (options.find((option) => option.id === value)?.label ?? value)}
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">{allLabel}</SelectItem>
          {options.map((option) => (
            <SelectItem key={option.id} value={option.id}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
