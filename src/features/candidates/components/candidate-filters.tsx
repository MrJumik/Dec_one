"use client";

import { useMemo, useState } from "react";
import { CalendarDaysIcon, ChevronDownIcon, SearchIcon, XIcon } from "lucide-react";
import { useTranslations } from "next-intl";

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
import { RECRUITER_OPTIONS } from "@/features/candidates/constants/mock-candidates";
import { CANDIDATE_SOURCE_OPTIONS } from "@/features/candidates/constants/candidate-source.constants";
import type { CandidateFiltersState } from "@/features/candidates/types/candidate.types";
import {
  getCandidateDatePresetRange,
  hasActiveFilters,
  type CandidateDatePreset,
} from "@/features/candidates/utils/filter-candidates";
import { cn } from "@/lib/utils";

const STAGE_OPTIONS = [
  "created",
  "applied",
  "interview",
  "hm_interview",
  "security_check",
  "offer",
  "onboarding",
  "hired",
  "rejected",
] as const;

const DATE_PRESETS: { value: CandidateDatePreset; labelKey: string }[] = [
  { value: "lastWeek", labelKey: "datePresets.lastWeek" },
  { value: "lastMonth", labelKey: "datePresets.lastMonth" },
  { value: "lastDay", labelKey: "datePresets.lastDay" },
  { value: "previousDay", labelKey: "datePresets.previousDay" },
];

interface CandidateFiltersProps {
  filters: CandidateFiltersState;
  /** Vacancy names already restricted by header base and recruiter access. */
  vacancyNames: readonly string[];
  onChange: (filters: CandidateFiltersState) => void;
  onClear: () => void;
  className?: string;
}

function FilterField({
  label,
  value,
  onValueChange,
  options,
}: {
  label: string;
  value: string;
  onValueChange: (value: string) => void;
  options: { value: string; label: string }[];
}) {
  return (
    <div className="min-w-[140px] flex-1 space-y-1.5">
      <Label className="text-xs font-medium text-muted-foreground">{label}</Label>
      <Select value={value} onValueChange={(next) => onValueChange(next ?? "all")}>
        <SelectTrigger className="h-10 w-full rounded-xl border-border bg-card/60">
          <SelectValue>
            {options.find((option) => option.value === value)?.label ?? value}
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

function CandidateFilters({
  filters,
  vacancyNames,
  onChange,
  onClear,
  className,
}: CandidateFiltersProps) {
  const tFilters = useTranslations("filters");
  const tStages = useTranslations("stages");
  const tSources = useTranslations("candidates.referral.sources");
  const tReferral = useTranslations("candidates.referral");
  const tCommon = useTranslations("common");
  const tLabels = useTranslations("common.labels");
  const vacancyOptions = useMemo(
    () => Array.from(new Set(vacancyNames)),
    [vacancyNames]
  );

  const update = (patch: Partial<CandidateFiltersState>) => {
    onChange({ ...filters, ...patch });
  };

  const filtersActive = hasActiveFilters(filters);
  const [dateOpen, setDateOpen] = useState(
    () => Boolean(filters.dateFrom || filters.dateTo)
  );

  return (
    <div
      className={cn(
        "rounded-2xl border border-border/80 bg-card/60 p-4 backdrop-blur-sm",
        className
      )}
    >
      <div className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="candidate-search" className="text-xs font-medium text-muted-foreground">
            {tCommon("search.label")}
          </Label>
          <div className="relative">
            <SearchIcon
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden
            />
            <Input
              id="candidate-search"
              type="search"
              value={filters.search}
              onChange={(e) => update({ search: e.target.value })}
              placeholder={tFilters("placeholders.candidates")}
              aria-label={tCommon("search.label")}
              className="h-10 rounded-xl border-border bg-card pl-9 pr-9"
            />
            {filters.search && (
              <button
                type="button"
                onClick={() => update({ search: "" })}
                className="absolute top-1/2 right-2 -translate-y-1/2 rounded-md p-1 text-muted-foreground transition-colors hover:text-foreground"
                aria-label={tCommon("search.clear")}
              >
                <XIcon className="size-4" />
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-end gap-3">
          <div className="min-w-[140px] flex-1 space-y-1.5">
            <Label htmlFor="candidate-keywords" className="text-xs font-medium text-muted-foreground">
              {tLabels("keywords")}
            </Label>
            <Input
              id="candidate-keywords"
              value={filters.keywords}
              onChange={(event) => update({ keywords: event.target.value })}
              placeholder={tFilters("placeholders.keywords")}
              className="h-10 rounded-xl border-border bg-card"
            />
          </div>
          <FilterField
            label={tLabels("position")}
            value={filters.position}
            onValueChange={(value) => update({ position: value })}
            options={[
              { value: "all", label: tFilters("allPositions") },
              ...vacancyOptions.map((vacancy) => ({ value: vacancy, label: vacancy })),
            ]}
          />
          <FilterField
            label={tLabels("stage")}
            value={filters.stage}
            onValueChange={(value) => update({ stage: value })}
            options={[
              { value: "all", label: tFilters("allStages") },
              ...STAGE_OPTIONS.map((stage) => ({
                value: stage,
                label: tStages(stage),
              })),
            ]}
          />
          <FilterField
            label={tReferral("filters.source")}
            value={filters.source}
            onValueChange={(value) => update({ source: value })}
            options={[
              { value: "all", label: tFilters("allSources") },
              ...CANDIDATE_SOURCE_OPTIONS.map((source) => ({
                value: source,
                label: tSources(source),
              })),
            ]}
          />
          <FilterField
            label={tLabels("recruiter")}
            value={filters.recruiter}
            onValueChange={(value) => update({ recruiter: value })}
            options={[
              { value: "all", label: tFilters("allRecruiters") },
              ...RECRUITER_OPTIONS.map((r) => ({ value: r, label: r })),
            ]}
          />
          <div className="min-w-[140px] flex-1 space-y-1.5">
            <Label className="text-xs font-medium text-muted-foreground">
              {tFilters("date")}
            </Label>
            <Button
              type="button"
              variant="outline"
              aria-expanded={dateOpen}
              onClick={() => setDateOpen((open) => !open)}
              className="h-10 w-full justify-between rounded-xl border-border bg-card/60 font-normal"
            >
              <span className="flex items-center gap-2">
                <CalendarDaysIcon className="size-4 text-muted-foreground" aria-hidden />
                <span>
                  {filters.dateFrom || filters.dateTo
                    ? `${filters.dateFrom || "…"} — ${filters.dateTo || "…"}`
                    : tFilters("anyDate")}
                </span>
              </span>
              <ChevronDownIcon
                className={cn(
                  "size-4 text-muted-foreground transition-transform",
                  dateOpen && "rotate-180"
                )}
                aria-hidden
              />
            </Button>
          </div>

          <Button
            variant="ghost"
            size="sm"
            onClick={onClear}
            disabled={!filtersActive}
            className="h-10 shrink-0 rounded-xl text-muted-foreground hover:text-foreground disabled:opacity-40"
          >
            {tCommon("actions.clearFilters")}
          </Button>
        </div>

        {dateOpen ? (
          <div className="rounded-xl border border-border/70 bg-card/40 p-3">
            <div className="flex flex-wrap items-end gap-3">
              <div className="min-w-[160px] flex-1 space-y-1.5">
                <Label
                  htmlFor="candidate-date-from"
                  className="text-xs font-medium text-muted-foreground"
                >
                  {tFilters("dateFrom")}
                </Label>
                <div className="relative">
                  <CalendarDaysIcon
                    className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground"
                    aria-hidden
                  />
                  <Input
                    id="candidate-date-from"
                    type="date"
                    value={filters.dateFrom}
                    max={filters.dateTo || undefined}
                    onChange={(event) => {
                      const dateFrom = event.target.value;
                      update({
                        dateFrom,
                        dateTo:
                          dateFrom && filters.dateTo && dateFrom > filters.dateTo
                            ? dateFrom
                            : filters.dateTo,
                      });
                    }}
                    aria-label={tFilters("dateFrom")}
                    className="h-10 rounded-xl border-border bg-card pl-8"
                  />
                </div>
              </div>
              <div className="min-w-[160px] flex-1 space-y-1.5">
                <Label
                  htmlFor="candidate-date-to"
                  className="text-xs font-medium text-muted-foreground"
                >
                  {tFilters("dateTo")}
                </Label>
                <div className="relative">
                  <CalendarDaysIcon
                    className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground"
                    aria-hidden
                  />
                  <Input
                    id="candidate-date-to"
                    type="date"
                    value={filters.dateTo}
                    min={filters.dateFrom || undefined}
                    onChange={(event) => update({ dateTo: event.target.value })}
                    aria-label={tFilters("dateTo")}
                    className="h-10 rounded-xl border-border bg-card pl-8"
                  />
                </div>
              </div>
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {DATE_PRESETS.map((preset) => (
                <Button
                  key={preset.value}
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-7 rounded-lg px-2 text-[11px]"
                  onClick={() => update(getCandidateDatePresetRange(preset.value))}
                >
                  {tFilters(preset.labelKey as "datePresets.lastWeek")}
                </Button>
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}

export { CandidateFilters };
