"use client";

import { useMemo, useEffect } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { format, addDays } from "date-fns";
import { useForm } from "react-hook-form";
import { useTranslations } from "next-intl";
import { z } from "zod";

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
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { Spinner } from "@/components/ui/spinner";
import {
  DepartmentSelectField,
  HiringManagerSelectField,
  RecruiterSelectField,
} from "@/features/positions/components/entity-select-fields";
import { PositionAccessFields } from "@/features/positions/components/position-access-fields";
import { PositionDatePicker } from "@/features/positions/components/position-date-picker";
import { CANDIDATE_BASE_IDS } from "@/features/candidates/constants/candidate-bases";
import { useAccessibleBases } from "@/features/candidates/hooks/use-candidate-bases";
import { CURRENCIES } from "@/features/positions/constants/mock-positions";
import { usePositionsMetaStore } from "@/features/positions/stores/positions-meta.store";
import type { CreatePositionInput } from "@/features/positions/types/position.types";

interface PositionDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (input: CreatePositionInput) => Promise<void> | void;
}

function PositionDrawer({ open, onOpenChange, onSubmit }: PositionDrawerProps) {
  const t = useTranslations("positions.drawer");
  const tLabels = useTranslations("common.labels");
  const tActions = useTranslations("common.actions");
  const tPriority = useTranslations("positions.priority");
  const tStatus = useTranslations("positions.status");
  const tAccess = useTranslations("positions.baseAccess");

  const departments = usePositionsMetaStore((s) => s.departments);
  const hiringManagers = usePositionsMetaStore((s) => s.hiringManagers);
  const recruiters = usePositionsMetaStore((s) => s.recruiters);
  const accessibleBases = useAccessibleBases();

  const schema = useMemo(
    () =>
      z.object({
        name: z.string().min(2, t("validation.nameRequired")),
        department: z.string().min(1),
        priority: z.enum(["critical", "high", "medium", "low"]),
        status: z.enum(["draft", "active", "paused", "closed"]),
        salaryFrom: z.coerce.number().min(0),
        salaryTo: z.coerce.number().min(0),
        currency: z.string().min(1),
        hiringGoal: z.coerce.number().min(1),
        recruiter: z.string().min(1),
        hiringManager: z.string().min(1),
        deadline: z.string().min(1, t("validation.deadlineRequired")),
        description: z.string().min(1),
        requirements: z.string().min(1),
        notes: z.string().optional(),
        keywords: z.array(z.string()).optional(),
        baseIds: z.array(z.enum(CANDIDATE_BASE_IDS)).min(1).optional(),
        allowedRecruiterIds: z.array(z.string()).min(1).optional(),
      }),
    [t]
  );

  type PositionFormValues = z.input<typeof schema>;
  type PositionFormOutput = z.output<typeof schema>;

  const getDefaults = (): CreatePositionInput => ({
    name: "",
    department: departments[0]?.name ?? "",
    priority: "medium",
    status: "draft",
    salaryFrom: 80000,
    salaryTo: 120000,
    currency: "UAH",
    hiringGoal: 1,
    recruiter: recruiters[0]?.fullName ?? "",
    hiringManager: hiringManagers[0]?.fullName ?? "",
    deadline: "",
    description: "",
    requirements: "",
    notes: "",
    keywords: [],
    baseIds: accessibleBases.map((base) => base.id),
    allowedRecruiterIds: recruiters.map((recruiter) => recruiter.fullName),
  });

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<PositionFormValues, unknown, PositionFormOutput>({
    resolver: zodResolver(schema),
    defaultValues: getDefaults(),
  });

  const department = watch("department");
  const priority = watch("priority");
  const status = watch("status");
  const currency = watch("currency");
  const recruiter = watch("recruiter");
  const hiringManager = watch("hiringManager");
  const baseIds = watch("baseIds") ?? [];
  const allowedRecruiterIds = watch("allowedRecruiterIds") ?? [];
  const deadline = watch("deadline");

  useEffect(() => {
    if (!open) {
      return;
    }

    setValue("deadline", format(addDays(new Date(), 30), "yyyy-MM-dd"));
  }, [open, setValue]);

  const onFormSubmit = handleSubmit(async (values) => {
    await onSubmit(values);
    reset(getDefaults());
    onOpenChange(false);
  });

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="flex w-full flex-col gap-0 overflow-hidden border-border bg-card p-0 sm:max-w-[520px]"
      >
        <SheetHeader className="border-b border-border px-6 py-5 text-left">
          <SheetTitle className="text-lg font-semibold">{t("title")}</SheetTitle>
          <SheetDescription>{t("description")}</SheetDescription>
        </SheetHeader>

        <form onSubmit={onFormSubmit} className="flex min-h-0 flex-1 flex-col" noValidate>
          <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
            <div className="space-y-1.5">
              <Label>{tLabels("positionName")}</Label>
              <Input
                {...register("name")}
                className="rounded-xl"
                placeholder={t("namePlaceholder")}
              />
              {errors.name && (
                <p className="text-xs text-destructive">{errors.name.message}</p>
              )}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <DepartmentSelectField
                value={department}
                onValueChange={(v) => setValue("department", v)}
              />
              <div className="space-y-1.5">
                <Label>{tLabels("priority")}</Label>
                <Select
                  value={priority}
                  onValueChange={(v) =>
                    v && setValue("priority", v as CreatePositionInput["priority"])
                  }
                >
                  <SelectTrigger className="rounded-xl">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="critical">{tPriority("critical")}</SelectItem>
                    <SelectItem value="high">{tPriority("high")}</SelectItem>
                    <SelectItem value="medium">{tPriority("medium")}</SelectItem>
                    <SelectItem value="low">{tPriority("low")}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label>{tLabels("salaryFrom")}</Label>
                <Input type="number" {...register("salaryFrom")} className="rounded-xl" />
              </div>
              <div className="space-y-1.5">
                <Label>{tLabels("salaryTo")}</Label>
                <Input type="number" {...register("salaryTo")} className="rounded-xl" />
              </div>
              <div className="space-y-1.5">
                <Label>{tLabels("currency")}</Label>
                <Select value={currency} onValueChange={(v) => v && setValue("currency", v)}>
                  <SelectTrigger className="rounded-xl">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {CURRENCIES.map((c) => (
                      <SelectItem key={c} value={c}>
                        {c}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>{tLabels("hiringGoal")}</Label>
                <Input type="number" {...register("hiringGoal")} className="rounded-xl" />
              </div>
              <div className="space-y-1.5">
                <Label>{tLabels("status")}</Label>
                <Select
                  value={status}
                  onValueChange={(v) =>
                    v && setValue("status", v as CreatePositionInput["status"])
                  }
                >
                  <SelectTrigger className="rounded-xl">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="draft">{tStatus("draft")}</SelectItem>
                    <SelectItem value="active">{tStatus("active")}</SelectItem>
                    <SelectItem value="paused">{tStatus("paused")}</SelectItem>
                    <SelectItem value="closed">{tStatus("closed")}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <RecruiterSelectField
                value={recruiter}
                onValueChange={(v) => setValue("recruiter", v)}
              />
              <HiringManagerSelectField
                value={hiringManager}
                onValueChange={(v) => setValue("hiringManager", v)}
              />
            </div>

            <div className="space-y-2 rounded-xl border border-border/60 bg-background/40 p-4">
              <p className="text-sm font-medium text-foreground">{tAccess("title")}</p>
              <p className="text-xs text-muted-foreground">{tAccess("description")}</p>
              <PositionAccessFields
                baseIds={baseIds}
                allowedRecruiterIds={allowedRecruiterIds}
                onChange={(next) => {
                  setValue("baseIds", next.baseIds, { shouldDirty: true });
                  setValue("allowedRecruiterIds", next.allowedRecruiterIds, { shouldDirty: true });
                }}
              />
            </div>

            <div className="space-y-1.5">
              <Label>{tLabels("deadline")}</Label>
              <PositionDatePicker value={deadline} onChange={(v) => setValue("deadline", v)} />
              {errors.deadline && (
                <p className="text-xs text-destructive">{errors.deadline.message}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label>{tLabels("description")}</Label>
              <Textarea {...register("description")} className="min-h-[88px] rounded-xl" />
            </div>

            <div className="space-y-1.5">
              <Label>{tLabels("requirements")}</Label>
              <Textarea {...register("requirements")} className="min-h-[88px] rounded-xl" />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-border px-6 py-4">
            <Button
              type="button"
              variant="outline"
              className="rounded-xl"
              onClick={() => onOpenChange(false)}
            >
              {tActions("cancel")}
            </Button>
            <Button type="submit" className="rounded-xl" disabled={isSubmitting}>
              {isSubmitting ? <Spinner size="sm" /> : tActions("createPosition")}
            </Button>
          </div>
        </form>
      </SheetContent>
    </Sheet>
  );
}

export { PositionDrawer };
