"use client";

import { useMemo } from "react";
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
import { POSITION_OPTIONS, RECRUITER_OPTIONS } from "@/features/candidates/constants/mock-candidates";
import { useScopedPositions } from "@/features/positions/hooks/use-scoped-positions";
import { useStatisticsFiltersStore } from "@/features/statistics/stores/statistics-filters.store";
import type { StatisticsDatePreset } from "@/features/statistics/types/statistics.types";

const DATE_PRESETS: StatisticsDatePreset[] = [
  "today",
  "week",
  "month",
  "quarter",
  "year",
  "custom",
];

function StatisticsFiltersPanel() {
  const t = useTranslations("statistics.filters");
  const filters = useStatisticsFiltersStore((state) => state.filters);
  const setFilters = useStatisticsFiltersStore((state) => state.setFilters);
  const resetFilters = useStatisticsFiltersStore((state) => state.resetFilters);
  const positions = useScopedPositions();

  const departments = useMemo(() => {
    const unique = new Set(positions.map((position) => position.department));
    return Array.from(unique).sort((a, b) => a.localeCompare(b));
  }, [positions]);

  return (
    <div className="rounded-2xl border border-border/80 bg-card/50 p-4 md:p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-foreground">{t("title")}</h3>
          <p className="text-xs text-muted-foreground">{t("description")}</p>
        </div>
        <Button variant="outline" size="sm" className="rounded-xl" onClick={resetFilters}>
          {t("reset")}
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <div className="space-y-2">
          <Label>{t("recruiter")}</Label>
          <Select
            value={filters.recruiter}
            onValueChange={(value) => {
              if (value) setFilters({ recruiter: value });
            }}
          >
            <SelectTrigger className="rounded-xl">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t("all")}</SelectItem>
              {RECRUITER_OPTIONS.map((recruiter) => (
                <SelectItem key={recruiter} value={recruiter}>
                  {recruiter}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label>{t("department")}</Label>
          <Select
            value={filters.department}
            onValueChange={(value) => {
              if (value) setFilters({ department: value });
            }}
          >
            <SelectTrigger className="rounded-xl">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t("all")}</SelectItem>
              {departments.map((department) => (
                <SelectItem key={department} value={department}>
                  {department}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label>{t("position")}</Label>
          <Select
            value={filters.position}
            onValueChange={(value) => {
              if (value) setFilters({ position: value });
            }}
          >
            <SelectTrigger className="rounded-xl">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t("all")}</SelectItem>
              {POSITION_OPTIONS.map((position) => (
                <SelectItem key={position} value={position}>
                  {position}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label>{t("dateRange")}</Label>
          <Select
            value={filters.datePreset}
            onValueChange={(value) => {
              if (value) setFilters({ datePreset: value as StatisticsDatePreset });
            }}
          >
            <SelectTrigger className="rounded-xl">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {DATE_PRESETS.map((preset) => (
                <SelectItem key={preset} value={preset}>
                  {t(`presets.${preset}`)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {filters.datePreset === "custom" ? (
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="stats-from">{t("customFrom")}</Label>
            <Input
              id="stats-from"
              type="date"
              value={filters.customFrom}
              onChange={(event) => setFilters({ customFrom: event.target.value })}
              className="rounded-xl"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="stats-to">{t("customTo")}</Label>
            <Input
              id="stats-to"
              type="date"
              value={filters.customTo}
              onChange={(event) => setFilters({ customTo: event.target.value })}
              className="rounded-xl"
            />
          </div>
        </div>
      ) : null}
    </div>
  );
}

export { StatisticsFiltersPanel };
