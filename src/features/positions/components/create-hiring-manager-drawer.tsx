"use client";

import { useEffect, useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { CreateDepartmentDrawer } from "@/features/positions/components/create-department-drawer";
import { EntitySelect } from "@/features/positions/components/entity-select";
import { usePositionsMetaStore } from "@/features/positions/stores/positions-meta.store";

interface CreateHiringManagerDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated: (managerName: string) => void;
}

type FieldErrors = Partial<Record<"fullName" | "email" | "department", string>>;

function CreateHiringManagerDrawer({
  open,
  onOpenChange,
  onCreated,
}: CreateHiringManagerDrawerProps) {
  const t = useTranslations("positions.createHiringManager");
  const tLabels = useTranslations("common.labels");
  const tActions = useTranslations("common.actions");
  const tToast = useTranslations("positions.toast");

  const departments = usePositionsMetaStore((s) => s.departments);
  const addHiringManager = usePositionsMetaStore((s) => s.addHiringManager);

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [department, setDepartment] = useState("");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [deptDrawerOpen, setDeptDrawerOpen] = useState(false);

  const departmentOptions = useMemo(
    () => departments.map((d) => ({ value: d.name, label: d.name })),
    [departments]
  );

  useEffect(() => {
    if (!open) return;
    if (departments.length === 0) {
      setDepartment("");
      return;
    }
    setDepartment((current) =>
      current && departments.some((d) => d.name === current)
        ? current
        : departments[0].name
    );
  }, [open, departments]);

  const reset = () => {
    setFullName("");
    setEmail("");
    setDepartment(departments[0]?.name ?? "");
    setErrors({});
  };

  const handleCreate = () => {
    const result = addHiringManager({ fullName, email, department });

    if (!result.ok) {
      setErrors({ [result.field ?? "fullName"]: result.error } as FieldErrors);
      return;
    }

    toast.success(tToast("entityCreated"));
    onCreated(result.entity.fullName);
    reset();
    onOpenChange(false);
  };

  const handleCancel = () => {
    reset();
    onOpenChange(false);
  };

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) reset();
    onOpenChange(nextOpen);
  };

  const clearError = (field: keyof FieldErrors) => {
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  return (
    <>
      <Sheet open={open} onOpenChange={handleOpenChange}>
        <SheetContent
          side="right"
          className="z-[60] flex w-full flex-col gap-0 border-border bg-card p-0 sm:max-w-[380px]"
        >
          <SheetHeader className="border-b border-border px-6 py-5 text-left">
            <SheetTitle>{t("title")}</SheetTitle>
            <SheetDescription>{t("description")}</SheetDescription>
          </SheetHeader>

          <div className="space-y-4 px-6 py-5">
            <div className="space-y-1.5">
              <Label>{tLabels("fullName")}</Label>
              <Input
                value={fullName}
                onChange={(e) => {
                  setFullName(e.target.value);
                  clearError("fullName");
                }}
                placeholder={t("namePlaceholder")}
                className={errors.fullName ? "rounded-xl border-destructive" : "rounded-xl"}
                aria-invalid={Boolean(errors.fullName)}
              />
              {errors.fullName && <p className="text-xs text-destructive">{errors.fullName}</p>}
            </div>

            <div className="space-y-1.5">
              <Label>{tLabels("email")}</Label>
              <Input
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  clearError("email");
                }}
                placeholder={t("emailPlaceholder")}
                className={errors.email ? "rounded-xl border-destructive" : "rounded-xl"}
                aria-invalid={Boolean(errors.email)}
              />
              {errors.email && <p className="text-xs text-destructive">{errors.email}</p>}
            </div>

            {departments.length === 0 ? (
              <div className="space-y-2 rounded-xl border border-dashed border-border p-4">
                <p className="text-sm text-muted-foreground">{t("noDepartments")}</p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="rounded-xl"
                  onClick={() => setDeptDrawerOpen(true)}
                >
                  {t("createDepartment")}
                </Button>
                {errors.department && (
                  <p className="text-xs text-destructive">{errors.department}</p>
                )}
              </div>
            ) : (
              <EntitySelect
                label={tLabels("department")}
                value={department}
                options={departmentOptions}
                onValueChange={(v) => {
                  setDepartment(v);
                  clearError("department");
                }}
                onCreateClick={() => setDeptDrawerOpen(true)}
                createLabel={t("createDepartmentLabel")}
                dropdownMode="inline"
                emptyMessage={t("emptyDepartments")}
              />
            )}
            {errors.department && departments.length > 0 && (
              <p className="text-xs text-destructive">{errors.department}</p>
            )}
          </div>

          <div className="mt-auto flex items-center justify-end gap-2 border-t border-border px-6 py-4">
            <Button type="button" variant="outline" className="rounded-xl" onClick={handleCancel}>
              {tActions("cancel")}
            </Button>
            <Button type="button" className="rounded-xl" onClick={handleCreate}>
              {tActions("create")}
            </Button>
          </div>
        </SheetContent>
      </Sheet>

      <CreateDepartmentDrawer
        open={deptDrawerOpen}
        onOpenChange={setDeptDrawerOpen}
        nested
        onCreated={(name) => {
          setDepartment(name);
          clearError("department");
        }}
      />
    </>
  );
}

export { CreateHiringManagerDrawer };
