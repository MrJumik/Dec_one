"use client";

import { useState } from "react";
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
import { Textarea } from "@/components/ui/textarea";
import { usePositionsMetaStore } from "@/features/positions/stores/positions-meta.store";

interface CreateDepartmentDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated: (departmentName: string) => void;
  nested?: boolean;
}

function CreateDepartmentDrawer({
  open,
  onOpenChange,
  onCreated,
  nested = false,
}: CreateDepartmentDrawerProps) {
  const t = useTranslations("positions.createDepartment");
  const tLabels = useTranslations("common.labels");
  const tActions = useTranslations("common.actions");
  const tToast = useTranslations("positions.toast");

  const addDepartment = usePositionsMetaStore((s) => s.addDepartment);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [errors, setErrors] = useState<{ name?: string; description?: string }>({});

  const reset = () => {
    setName("");
    setDescription("");
    setErrors({});
  };

  const handleCreate = () => {
    const result = addDepartment({ name, description });

    if (!result.ok) {
      setErrors({ [result.field ?? "name"]: result.error });
      return;
    }

    toast.success(tToast("entityCreated"));
    onCreated(result.entity.name);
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

  return (
    <Sheet open={open} onOpenChange={handleOpenChange}>
      <SheetContent side="right" className={cnSheet(nested)}>
        <SheetHeader className="border-b border-border px-6 py-5 text-left">
          <SheetTitle>{t("title")}</SheetTitle>
          <SheetDescription>{t("description")}</SheetDescription>
        </SheetHeader>

        <div className="space-y-4 px-6 py-5">
          <div className="space-y-1.5">
            <Label>{t("nameLabel")}</Label>
            <Input
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
              }}
              placeholder={t("namePlaceholder")}
              className={cnInput(errors.name)}
              aria-invalid={Boolean(errors.name)}
            />
            {errors.name && <p className="text-xs text-destructive">{errors.name}</p>}
          </div>
          <div className="space-y-1.5">
            <Label>{tLabels("description")}</Label>
            <Textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={t("descriptionPlaceholder")}
              className="min-h-[96px] rounded-xl"
            />
          </div>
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
  );
}

function cnSheet(nested: boolean) {
  return [
    "flex w-full flex-col gap-0 border-border bg-card p-0 sm:max-w-[380px]",
    nested ? "z-[70]" : "z-[60]",
  ].join(" ");
}

function cnInput(error?: string) {
  return ["rounded-xl", error && "border-destructive"].filter(Boolean).join(" ");
}

export { CreateDepartmentDrawer };
