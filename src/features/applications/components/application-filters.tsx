"use client";

import { SearchIcon, XIcon } from "lucide-react";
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
import { APPLICATION_OWNER_OPTIONS } from "@/features/applications/constants/application-owners";
import type { ApplicationFiltersState } from "@/features/applications/types/application-filters.types";
import type { ApplicationSource, ApplicationStatus } from "@/features/applications/types/application.types";
import { hasActiveApplicationFilters } from "@/features/applications/utils/filter-applications";
import { cn } from "@/lib/utils";

const STATUS_OPTIONS: ApplicationStatus[] = [
  "new",
  "assigned",
  "under_review",
  "approved",
  "rejected",
  "needs_info",
  "archived",
  "duplicate",
];

const SOURCE_OPTIONS: ApplicationSource[] = [
  "google_forms",
  "work_ua",
  "robota_ua",
  "linkedin",
  "referral",
  "manual",
];

interface ApplicationFiltersProps {
  filters: ApplicationFiltersState;
  onChange: (filters: ApplicationFiltersState) => void;
  onClear: () => void;
  className?: string;
}

function ApplicationFilters({
  filters,
  onChange,
  onClear,
  className,
}: ApplicationFiltersProps) {
  const t = useTranslations("applications.filters");
  const tStatus = useTranslations("applications.status");

  return (
    <div
      className={cn(
        "flex flex-col gap-4 rounded-2xl border border-border/80 bg-card/70 p-4",
        className
      )}
    >
      <div className="relative">
        <SearchIcon
          className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden
        />
        <Input
          value={filters.search}
          onChange={(event) => onChange({ ...filters, search: event.target.value })}
          placeholder={t("searchPlaceholder")}
          className="rounded-xl pl-9"
        />
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-1.5">
          <Label className="text-xs text-muted-foreground">{t("status")}</Label>
          <Select
            value={filters.status}
            onValueChange={(value) =>
              onChange({ ...filters, status: value as ApplicationFiltersState["status"] })
            }
          >
            <SelectTrigger className="rounded-xl">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t("allStatuses")}</SelectItem>
              {STATUS_OPTIONS.map((status) => (
                <SelectItem key={status} value={status}>
                  {tStatus(status)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label className="text-xs text-muted-foreground">{t("source")}</Label>
          <Select
            value={filters.source}
            onValueChange={(value) =>
              onChange({ ...filters, source: value as ApplicationFiltersState["source"] })
            }
          >
            <SelectTrigger className="rounded-xl">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t("allSources")}</SelectItem>
              {SOURCE_OPTIONS.map((source) => (
                <SelectItem key={source} value={source}>
                  {t(`sources.${source}`)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label className="text-xs text-muted-foreground">{t("owner")}</Label>
          <Select
            value={filters.owner}
            onValueChange={(value) => onChange({ ...filters, owner: value ?? "all" })}
          >
            <SelectTrigger className="rounded-xl">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t("allOwners")}</SelectItem>
              <SelectItem value="unassigned">{t("unassigned")}</SelectItem>
              {APPLICATION_OWNER_OPTIONS.map((owner) => (
                <SelectItem key={owner.id} value={owner.id}>
                  {owner.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {hasActiveApplicationFilters(filters) ? (
          <div className="flex items-end">
            <Button variant="ghost" size="sm" className="rounded-xl" onClick={onClear}>
              <XIcon className="size-4" aria-hidden />
              {t("clear")}
            </Button>
          </div>
        ) : null}
      </div>
    </div>
  );
}

export { ApplicationFilters };
