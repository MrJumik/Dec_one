"use client";

import { useTranslations } from "next-intl";

import { MultiSelect, type MultiSelectOption } from "@/components/shared/multi-select";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DATA_ACCESS_SCOPES,
  DATA_SCOPE_MODULES,
  type CustomScopeMap,
  type DataAccessScope,
  type DataScopeModule,
} from "@/features/auth/types/auth.types";

const INHERIT_SCOPE = "__inherit__" as const;

interface DataScopeEditorProps {
  scopes: Partial<Record<DataScopeModule, DataAccessScope>>;
  customScopes: CustomScopeMap;
  onChange: (
    module: DataScopeModule,
    scope: DataAccessScope,
    custom?: CustomScopeMap[DataScopeModule]
  ) => void;
  onReset?: (module: DataScopeModule) => void;
  defaults?: Partial<Record<DataScopeModule, DataAccessScope>>;
  includeInherit?: boolean;
  userOptions?: MultiSelectOption[];
  departmentOptions?: MultiSelectOption[];
}

function DataScopeEditor({
  scopes,
  customScopes,
  onChange,
  onReset,
  defaults,
  includeInherit = false,
  userOptions = [],
  departmentOptions = [],
}: DataScopeEditorProps) {
  const tModules = useTranslations("accessControl.modules");
  const tScopes = useTranslations("accessControl.scopes");
  const tLabels = useTranslations("accessControl.labels");
  const tDecisions = useTranslations("accessControl.decisions");
  const tUsers = useTranslations("users.detail.permissions");

  return (
    <div className="space-y-4">
      {DATA_SCOPE_MODULES.map((module) => {
        const hasOverride = Boolean(scopes[module]);
        const scope = scopes[module] ?? defaults?.[module] ?? "own";
        const custom = customScopes[module] ?? { userIds: [], departmentIds: [] };
        const showInherit = includeInherit && !hasOverride;

        return (
          <section
            key={module}
            className="rounded-xl border border-border/60 bg-background/40 p-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm font-medium text-foreground">{tModules(module)}</p>
                <p className="text-xs text-muted-foreground">
                  {showInherit ? tUsers("roleDefault") : tUsers("personalOverride")}
                </p>
              </div>
              <Select
                value={showInherit ? INHERIT_SCOPE : scope}
                onValueChange={(value) => {
                  if (value === INHERIT_SCOPE) {
                    onReset?.(module);
                    return;
                  }

                  onChange(module, value as DataAccessScope, custom);
                }}
              >
                <SelectTrigger
                  className="h-9 w-[160px] rounded-lg"
                  aria-label={tModules(module)}
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {includeInherit ? (
                    <SelectItem value={INHERIT_SCOPE}>{tDecisions("inherit")}</SelectItem>
                  ) : null}
                  {DATA_ACCESS_SCOPES.map((option) => (
                    <SelectItem key={option} value={option}>
                      {tScopes(option)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {(hasOverride || !includeInherit) && scope === "custom" ? (
              <div className="mt-4 grid gap-4 md:grid-cols-2">
                <MultiSelect
                  label={tLabels("users")}
                  options={userOptions}
                  value={custom.userIds}
                  onChange={(value) => onChange(module, "custom", { ...custom, userIds: value })}
                  placeholder={tUsers("selectUsers")}
                />
                <MultiSelect
                  label={tLabels("departments")}
                  options={departmentOptions}
                  value={custom.departmentIds}
                  onChange={(value) =>
                    onChange(module, "custom", { ...custom, departmentIds: value })
                  }
                  placeholder={tUsers("selectDepartments")}
                />
              </div>
            ) : null}
          </section>
        );
      })}
    </div>
  );
}

export { DataScopeEditor };
