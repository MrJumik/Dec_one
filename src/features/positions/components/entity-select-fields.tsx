"use client";

import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";

import { CreateDepartmentDrawer } from "@/features/positions/components/create-department-drawer";
import { CreateHiringManagerDrawer } from "@/features/positions/components/create-hiring-manager-drawer";
import { CreateRecruiterDrawer } from "@/features/positions/components/create-recruiter-drawer";
import { EntitySelect } from "@/features/positions/components/entity-select";
import { usePositionsMetaStore } from "@/features/positions/stores/positions-meta.store";
import { cn } from "@/lib/utils";

interface DepartmentSelectFieldProps {
  value: string;
  onValueChange: (value: string) => void;
  label?: string;
  labelClassName?: string;
  className?: string;
  disabled?: boolean;
}

function DepartmentSelectField({
  value,
  onValueChange,
  label,
  labelClassName,
  className,
  disabled,
}: DepartmentSelectFieldProps) {
  const t = useTranslations("positions.entitySelect");
  const departments = usePositionsMetaStore((s) => s.departments);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const options = useMemo(
    () => departments.map((d) => ({ value: d.name, label: d.name, description: d.description })),
    [departments]
  );

  return (
    <>
      <EntitySelect
        label={label ?? t("department")}
        labelClassName={labelClassName}
        value={value}
        options={options}
        onValueChange={onValueChange}
        onCreateClick={() => setDrawerOpen(true)}
        createLabel={t("createDepartment")}
        searchPlaceholder={t("searchDepartments")}
        emptyMessage={t("noDepartments")}
        disabled={disabled}
        className={className}
      />
      <CreateDepartmentDrawer
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        onCreated={onValueChange}
      />
    </>
  );
}

interface HiringManagerSelectFieldProps {
  value: string;
  onValueChange: (value: string) => void;
  label?: string;
  labelClassName?: string;
  className?: string;
  disabled?: boolean;
}

function HiringManagerSelectField({
  value,
  onValueChange,
  label,
  labelClassName,
  className,
  disabled,
}: HiringManagerSelectFieldProps) {
  const t = useTranslations("positions.entitySelect");
  const hiringManagers = usePositionsMetaStore((s) => s.hiringManagers);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const options = useMemo(
    () =>
      hiringManagers.map((m) => ({
        value: m.fullName,
        label: m.fullName,
        description: `${m.department} · ${m.email}`,
      })),
    [hiringManagers]
  );

  return (
    <>
      <EntitySelect
        label={label ?? t("hiringManager")}
        labelClassName={labelClassName}
        value={value}
        options={options}
        onValueChange={onValueChange}
        onCreateClick={() => setDrawerOpen(true)}
        createLabel={t("createHiringManager")}
        searchPlaceholder={t("searchHiringManagers")}
        emptyMessage={t("noHiringManagers")}
        disabled={disabled}
        className={className}
      />
      <CreateHiringManagerDrawer
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        onCreated={onValueChange}
      />
    </>
  );
}

interface RecruiterSelectFieldProps {
  value: string;
  onValueChange: (value: string) => void;
  label?: string;
  labelClassName?: string;
  className?: string;
  disabled?: boolean;
}

function RecruiterSelectField({
  value,
  onValueChange,
  label,
  labelClassName,
  className,
  disabled,
}: RecruiterSelectFieldProps) {
  const tEntity = useTranslations("positions.entitySelect");
  const tRoles = useTranslations("auth.roles");
  const recruiters = usePositionsMetaStore((s) => s.recruiters);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const options = useMemo(
    () =>
      recruiters.map((r) => ({
        value: r.fullName,
        label: r.fullName,
        description: tEntity("roleDescription", {
          role: r.role === "team_lead" ? tRoles("team_lead") : tRoles("recruiter"),
          department: r.department,
        }),
      })),
    [recruiters, tEntity, tRoles]
  );

  return (
    <>
      <EntitySelect
        label={label ?? tEntity("recruiter")}
        labelClassName={cn(labelClassName)}
        value={value}
        options={options}
        onValueChange={onValueChange}
        onCreateClick={() => setDrawerOpen(true)}
        createLabel={tEntity("createRecruiter")}
        searchPlaceholder={tEntity("searchRecruiters")}
        emptyMessage={tEntity("noRecruiters")}
        disabled={disabled}
        className={className}
      />
      <CreateRecruiterDrawer
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        onCreated={onValueChange}
      />
    </>
  );
}

export { DepartmentSelectField, HiringManagerSelectField, RecruiterSelectField };
