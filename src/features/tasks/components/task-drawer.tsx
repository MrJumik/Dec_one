"use client";

import { useEffect, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { format, addDays } from "date-fns";
import { PlusIcon } from "lucide-react";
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
import { useCandidatesList } from "@/features/candidates/hooks/use-candidates";
import { useScopedPositions } from "@/features/positions/hooks/use-scoped-positions";
import { PositionDatePicker } from "@/features/positions/components/position-date-picker";
import { usePositionsMetaStore } from "@/features/positions/stores/positions-meta.store";
import type { CreateTaskInput, TaskPriority } from "@/features/tasks/types/task.types";
import { useUsersStore } from "@/features/users/stores/users.store";

const TASK_PRIORITIES: TaskPriority[] = ["critical", "high", "medium", "low"];

const schema = z.object({
  title: z.string().min(2, "Title is required"),
  description: z.string().min(1, "Description is required"),
  assignedRecruiter: z.string().min(1, "Assignee is required"),
  deadline: z.string().min(1, "Deadline is required"),
  priority: z.enum(["critical", "high", "medium", "low"]),
  candidateId: z.string().optional(),
  position: z.string().optional(),
  vacancyId: z.string().optional(),
  vacancyName: z.string().optional(),
  department: z.string().optional(),
});

type TaskFormValues = z.infer<typeof schema>;

interface TaskDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (input: CreateTaskInput) => Promise<void> | void;
}

function TaskDrawer({ open, onOpenChange, onSubmit }: TaskDrawerProps) {
  const t = useTranslations("tasks");
  const tCommon = useTranslations("common");
  const { candidates } = useCandidatesList();
  const positions = useScopedPositions();
  const departments = usePositionsMetaStore((state) => state.departments);
  const users = useUsersStore((state) => state.users);
  const [showRelated, setShowRelated] = useState(false);

  const assigneeOptions = users.filter(
    (user) => user.status === "active" && user.role !== "admin"
  );

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<TaskFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      title: "",
      description: "",
      assignedRecruiter: assigneeOptions[0]?.fullName ?? "",
      deadline: "",
      priority: "medium",
      candidateId: undefined,
      position: undefined,
      vacancyId: undefined,
      vacancyName: undefined,
      department: undefined,
    },
  });

  const assignedRecruiter = watch("assignedRecruiter");
  const priority = watch("priority");
  const deadline = watch("deadline");
  const candidateId = watch("candidateId");
  const vacancyId = watch("vacancyId");
  const department = watch("department");

  useEffect(() => {
    if (!open) {
      setShowRelated(false);
      return;
    }

    setValue("deadline", format(addDays(new Date(), 7), "yyyy-MM-dd"));
    if (!assignedRecruiter && assigneeOptions[0]) {
      setValue("assignedRecruiter", assigneeOptions[0].fullName);
    }
  }, [assigneeOptions, assignedRecruiter, open, setValue]);

  useEffect(() => {
    const candidate = candidates.find((entry) => entry.id === candidateId);
    if (candidate) {
      setValue("position", candidate.position);
    }
  }, [candidateId, candidates, setValue]);

  useEffect(() => {
    const vacancy = positions.find((entry) => entry.id === vacancyId);
    if (vacancy) {
      setValue("vacancyName", vacancy.name);
      setValue("position", vacancy.name);
    }
  }, [positions, setValue, vacancyId]);

  const onFormSubmit = handleSubmit(async (values) => {
    const candidate = values.candidateId
      ? candidates.find((entry) => entry.id === values.candidateId)
      : undefined;
    const vacancy = values.vacancyId
      ? positions.find((entry) => entry.id === values.vacancyId)
      : undefined;

    const input: CreateTaskInput = {
      title: values.title.trim(),
      description: values.description.trim(),
      assignedRecruiter: values.assignedRecruiter,
      deadline: values.deadline,
      priority: values.priority,
      candidateId: values.candidateId || undefined,
      candidateName: candidate?.fullName,
      position: values.position || vacancy?.name || candidate?.position,
      vacancyId: values.vacancyId || undefined,
      vacancyName: vacancy?.name,
      department: values.department || undefined,
    };

    await onSubmit(input);
    reset({
      title: "",
      description: "",
      assignedRecruiter: assigneeOptions[0]?.fullName ?? "",
      deadline: format(addDays(new Date(), 7), "yyyy-MM-dd"),
      priority: "medium",
    });
    setShowRelated(false);
    onOpenChange(false);
  });

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="flex w-full flex-col gap-0 overflow-hidden border-border bg-card p-0 sm:max-w-[520px]"
      >
        <SheetHeader className="border-b border-border px-6 py-5 text-left">
          <SheetTitle className="text-lg font-semibold">{t("drawer.title")}</SheetTitle>
          <SheetDescription>{t("drawer.description")}</SheetDescription>
        </SheetHeader>

        <form onSubmit={onFormSubmit} className="flex min-h-0 flex-1 flex-col" noValidate>
          <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
            <div className="space-y-1.5">
              <Label>{t("fields.title")}</Label>
              <Input
                {...register("title")}
                placeholder={t("drawer.titlePlaceholder")}
                className="rounded-xl"
              />
              {errors.title ? (
                <p className="text-xs text-destructive">{errors.title.message}</p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label>{tCommon("labels.description")}</Label>
              <Textarea
                {...register("description")}
                placeholder={t("drawer.descriptionPlaceholder")}
                className="min-h-[96px] rounded-xl"
              />
              {errors.description ? (
                <p className="text-xs text-destructive">{errors.description.message}</p>
              ) : null}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>{t("drawer.assignee")}</Label>
                <Select
                  value={assignedRecruiter}
                  onValueChange={(value) => value && setValue("assignedRecruiter", value)}
                >
                  <SelectTrigger className="rounded-xl">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {assigneeOptions.map((user) => (
                      <SelectItem key={user.id} value={user.fullName}>
                        {user.fullName}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>{tCommon("labels.priority")}</Label>
                <Select
                  value={priority}
                  onValueChange={(value) =>
                    value && setValue("priority", value as TaskFormValues["priority"])
                  }
                >
                  <SelectTrigger className="rounded-xl">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {TASK_PRIORITIES.map((value) => (
                      <SelectItem key={value} value={value}>
                        {t(`priority.${value}`)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>{tCommon("labels.deadline")}</Label>
              <PositionDatePicker value={deadline} onChange={(value) => setValue("deadline", value)} />
              {errors.deadline ? (
                <p className="text-xs text-destructive">{errors.deadline.message}</p>
              ) : null}
            </div>

            {!showRelated ? (
              <Button
                type="button"
                variant="outline"
                className="w-full rounded-xl"
                onClick={() => setShowRelated(true)}
              >
                <PlusIcon className="size-4" aria-hidden />
                {t("drawer.addRelatedObject")}
              </Button>
            ) : (
              <div className="space-y-4 rounded-xl border border-border/70 bg-muted/10 p-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-medium text-foreground">{t("drawer.relatedObjects")}</p>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="rounded-lg"
                    onClick={() => {
                      setShowRelated(false);
                      setValue("candidateId", undefined);
                      setValue("vacancyId", undefined);
                      setValue("vacancyName", undefined);
                      setValue("department", undefined);
                      setValue("position", undefined);
                    }}
                  >
                    {t("drawer.removeRelated")}
                  </Button>
                </div>

                <div className="space-y-1.5">
                  <Label>{tCommon("labels.candidate")}</Label>
                  <Select
                    value={candidateId ?? ""}
                    onValueChange={(value) => setValue("candidateId", value || undefined)}
                  >
                    <SelectTrigger className="rounded-xl">
                      <SelectValue placeholder={t("drawer.selectCandidateOptional")} />
                    </SelectTrigger>
                    <SelectContent>
                      {candidates.map((candidate) => (
                        <SelectItem key={candidate.id} value={candidate.id}>
                          {candidate.fullName}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label>{tCommon("labels.position")}</Label>
                  <Select
                    value={vacancyId ?? ""}
                    onValueChange={(value) => setValue("vacancyId", value || undefined)}
                  >
                    <SelectTrigger className="rounded-xl">
                      <SelectValue placeholder={t("drawer.selectVacancyOptional")} />
                    </SelectTrigger>
                    <SelectContent>
                      {positions.map((position) => (
                        <SelectItem key={position.id} value={position.id}>
                          {position.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label>{tCommon("labels.department")}</Label>
                  <Select
                    value={department ?? ""}
                    onValueChange={(value) => setValue("department", value || undefined)}
                  >
                    <SelectTrigger className="rounded-xl">
                      <SelectValue placeholder={t("drawer.selectDepartmentOptional")} />
                    </SelectTrigger>
                    <SelectContent>
                      {departments.map((entry) => (
                        <SelectItem key={entry.id} value={entry.name}>
                          {entry.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            )}
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-border px-6 py-4">
            <Button
              type="button"
              variant="outline"
              className="rounded-xl"
              onClick={() => onOpenChange(false)}
            >
              {tCommon("actions.cancel")}
            </Button>
            <Button type="submit" className="rounded-xl" disabled={isSubmitting}>
              {isSubmitting ? <Spinner size="sm" /> : tCommon("actions.create")}
            </Button>
          </div>
        </form>
      </SheetContent>
    </Sheet>
  );
}

export { TaskDrawer };
