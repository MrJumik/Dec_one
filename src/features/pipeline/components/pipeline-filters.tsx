"use client";

import { SearchIcon, XIcon } from "lucide-react";
import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  POSITION_OPTIONS,
  RECRUITER_OPTIONS,
} from "@/features/candidates/constants/mock-candidates";
import {
  PIPELINE_STAGES,
  resolveStageDisplayLabel,
} from "@/features/pipeline/constants/pipeline-stages";
import type { PipelineFiltersState } from "@/features/pipeline/types/pipeline.types";
import type { PipelineStageDefinition } from "@/features/pipeline/types/pipeline-stage.types";
import { hasActivePipelineFilters } from "@/features/pipeline/utils/pipeline-helpers";
import { cn } from "@/lib/utils";

interface PipelineFiltersProps {
  filters: PipelineFiltersState;
  onChange: (filters: PipelineFiltersState) => void;
  onClear: () => void;
  stages?: readonly PipelineStageDefinition[];
  className?: string;
}

function PipelineFilters({
  filters,
  onChange,
  onClear,
  stages,
  className,
}: PipelineFiltersProps) {
  const tFilters = useTranslations("filters");
  const tStages = useTranslations("stages");
  const tLabels = useTranslations("common.labels");
  const tCommon = useTranslations("common");

  const update = (patch: Partial<PipelineFiltersState>) => {
    onChange({ ...filters, ...patch });
  };

  const filtersActive = hasActivePipelineFilters(filters);
  const stageOptions =
    stages && stages.length > 0
      ? stages.map((stage) => ({
          value: stage.id,
          label: resolveStageDisplayLabel(
            stage,
            (key) => tStages(key as never),
            (key) => tStages.has(key as never)
          ),
        }))
      : PIPELINE_STAGES.map((stage) => ({ value: stage, label: tStages(stage) }));

  return (
    <div
      className={cn(
        "rounded-2xl border border-border/80 bg-card/60 p-4 backdrop-blur-sm",
        className
      )}
    >
      <div className="flex flex-col gap-4 xl:flex-row xl:items-end">
        <div className="min-w-[200px] flex-1 space-y-1.5">
          <Label className="text-xs font-medium text-muted-foreground">
            {tLabels("candidate")}
          </Label>
          <div className="relative">
            <SearchIcon
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden
            />
            <Input
              value={filters.search}
              onChange={(e) => update({ search: e.target.value })}
              placeholder={tFilters("placeholders.pipeline")}
              className="h-10 rounded-xl border-border bg-card/60 pl-9"
            />
          </div>
        </div>

        <div className="grid flex-1 grid-cols-2 gap-3 md:grid-cols-4">
          <FilterSelect
            label={tLabels("position")}
            value={filters.position}
            onValueChange={(v) => update({ position: v })}
            options={[
              { value: "all", label: tFilters("allPositions") },
              ...POSITION_OPTIONS.map((p) => ({ value: p, label: p })),
            ]}
          />
          <FilterSelect
            label={tLabels("recruiter")}
            value={filters.recruiter}
            onValueChange={(v) => update({ recruiter: v })}
            options={[
              { value: "all", label: tFilters("allRecruiters") },
              ...RECRUITER_OPTIONS.map((r) => ({ value: r, label: r })),
            ]}
          />
          <FilterSelect
            label={tLabels("stage")}
            value={filters.stage}
            onValueChange={(v) => update({ stage: v })}
            options={[{ value: "all", label: tFilters("allStages") }, ...stageOptions]}
          />
        </div>

        <div className="flex min-w-[160px] items-end pb-0.5">
          <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-border/70 bg-card/60 px-3 py-2.5">
            <Checkbox
              checked={filters.duplicatesOnly}
              onCheckedChange={(checked) => update({ duplicatesOnly: checked === true })}
              aria-label={tFilters("duplicatesOnly")}
            />
            <span className="text-sm font-medium text-foreground">{tFilters("duplicatesOnly")}</span>
          </label>
        </div>

        {filtersActive && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="shrink-0 rounded-xl"
            onClick={onClear}
          >
            <XIcon className="size-4" aria-hidden />
            {tCommon("actions.clearFilters")}
          </Button>
        )}
      </div>
    </div>
  );
}

function FilterSelect({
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
    <div className="space-y-1.5">
      <Label className="text-xs font-medium text-muted-foreground">{label}</Label>
      <Select value={value} onValueChange={(v) => onValueChange(v ?? "all")}>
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

export { PipelineFilters };
