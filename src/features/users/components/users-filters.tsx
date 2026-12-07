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
import { DEPARTMENT_OPTIONS, TEAM_LEAD_OPTIONS } from "@/features/users/constants/mock-users";
import { useRoleOptions } from "@/features/users/hooks/use-role-options";
import type { UserFiltersState } from "@/features/users/types/user.types";
import { hasActiveUserFilters } from "@/features/users/utils/filter-users";
import { cn } from "@/lib/utils";

const STATUS_OPTIONS = ["active", "inactive", "pending"] as const;

interface UsersFiltersProps {
  filters: UserFiltersState;
  onChange: (filters: UserFiltersState) => void;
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
          <SelectValue />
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

function UsersFilters({ filters, onChange, onClear, className }: UsersFiltersProps) {
  const tFilters = useTranslations("filters");
  const tUsers = useTranslations("users.filters");
  const tCommon = useTranslations("common");
  const roleOptions = useRoleOptions();

  const update = (patch: Partial<UserFiltersState>) => {
    onChange({ ...filters, ...patch });
  };

  const filtersActive = hasActiveUserFilters(filters);

  return (
    <div
      className={cn(
        "rounded-2xl border border-border/80 bg-card/60 p-4 backdrop-blur-sm",
        className
      )}
    >
      <div className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="user-search" className="text-xs font-medium text-muted-foreground">
            {tCommon("search.label")}
          </Label>
          <div className="relative">
            <SearchIcon
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden
            />
            <Input
              id="user-search"
              type="search"
              value={filters.search}
              onChange={(event) => update({ search: event.target.value })}
              placeholder={tFilters("placeholders.users")}
              aria-label={tCommon("search.label")}
              className="h-10 rounded-xl border-border bg-card pl-9 pr-9"
            />
            {filters.search ? (
              <button
                type="button"
                onClick={() => update({ search: "" })}
                className="absolute top-1/2 right-2 -translate-y-1/2 rounded-md p-1 text-muted-foreground transition-colors hover:text-foreground"
                aria-label={tCommon("search.clear")}
              >
                <XIcon className="size-4" />
              </button>
            ) : null}
          </div>
        </div>

        <div className="flex flex-wrap items-end gap-3">
          <FilterField
            label={tUsers("department")}
            value={filters.department}
            onValueChange={(value) => update({ department: value })}
            options={[
              { value: "all", label: tFilters("allDepartments") },
              ...DEPARTMENT_OPTIONS.map((department) => ({
                value: department,
                label: department,
              })),
            ]}
          />
          <FilterField
            label={tUsers("role")}
            value={filters.role}
            onValueChange={(value) => update({ role: value })}
            options={[
              { value: "all", label: tFilters("allRoles") },
              ...roleOptions,
            ]}
          />
          <FilterField
            label={tUsers("status")}
            value={filters.status}
            onValueChange={(value) => update({ status: value })}
            options={[
              { value: "all", label: tFilters("allStatuses") },
              ...STATUS_OPTIONS.map((status) => ({
                value: status,
                label: tFilters(`status.${status}`),
              })),
            ]}
          />
          <FilterField
            label={tUsers("teamLead")}
            value={filters.teamLead}
            onValueChange={(value) => update({ teamLead: value })}
            options={[
              { value: "all", label: tFilters("allTeamLeads") },
              ...TEAM_LEAD_OPTIONS.map((teamLead) => ({
                value: teamLead,
                label: teamLead,
              })),
            ]}
          />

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
      </div>
    </div>
  );
}

export { UsersFilters };
