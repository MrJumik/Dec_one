"use client";

import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { format, parseISO } from "date-fns";
import { CalendarIcon, ClockIcon, ExternalLinkIcon, PlusIcon, XIcon } from "lucide-react";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { useCandidatesList } from "@/features/candidates/hooks/use-candidates";
import { useScopedPositions } from "@/features/positions/hooks/use-scoped-positions";
import { PositionDatePicker } from "@/features/positions/components/position-date-picker";
import { usePositionsMetaStore } from "@/features/positions/stores/positions-meta.store";
import { TaskPriorityBadge } from "@/features/tasks/components/task-priority-badge";
import { TaskStatusBadge } from "@/features/tasks/components/task-status-badge";
import type { TaskPermissions } from "@/features/tasks/hooks/use-task-permissions";
import type { Task, TaskPriority, TaskStatus } from "@/features/tasks/types/task.types";
import { formatTaskDeadline } from "@/features/tasks/utils/task-helpers";
import { useUsersStore } from "@/features/users/stores/users.store";
import { ROUTES } from "@/lib/constants/routes";
import { cn } from "@/lib/utils";

interface TaskPreviewProps {
  task: Task | null;
  permissions: TaskPermissions;
  onClose: () => void;
  onUpdate: (id: string, updates: Partial<Task>) => void;
  onComplete?: (task: Task) => void;
  className?: string;
}

const TASK_STATUSES: TaskStatus[] = ["todo", "in_progress", "done", "cancelled"];
const TASK_PRIORITIES: TaskPriority[] = ["critical", "high", "medium", "low"];

function TaskPreviewContent({
  task,
  permissions,
  onClose,
  onUpdate,
  onComplete,
}: {
  task: Task;
  permissions: TaskPermissions;
  onClose: () => void;
  onUpdate: (id: string, updates: Partial<Task>) => void;
  onComplete?: (task: Task) => void;
}) {
  const tCommon = useTranslations("common");
  const tTasks = useTranslations("tasks");
  const { candidates } = useCandidatesList();
  const positions = useScopedPositions();
  const departments = usePositionsMetaStore((state) => state.departments);
  const users = useUsersStore((state) => state.users);
  const canEdit = permissions.canEditAll;
  const hasRelatedObjects = Boolean(
    task.candidateId || task.vacancyId || task.department || task.position
  );
  const [showRelated, setShowRelated] = useState(hasRelatedObjects);

  const assigneeOptions = users.filter(
    (user) => user.status === "active" && user.role !== "admin"
  );

  const handleStatusChange = (status: TaskStatus) => {
    if (status === "done") {
      onComplete?.(task);
      return;
    }

    onUpdate(task.id, { status });
    toast.success(
      tTasks("toast.statusUpdated", {
        status: tTasks(`status.${status}`),
      })
    );
  };

  const clearRelatedObjects = () => {
    onUpdate(task.id, {
      candidateId: undefined,
      candidateName: undefined,
      position: undefined,
      vacancyId: undefined,
      vacancyName: undefined,
      department: undefined,
    });
    setShowRelated(false);
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-2">
          {canEdit ? (
            <Input
              value={task.title}
              onChange={(e) => onUpdate(task.id, { title: e.target.value })}
              className="rounded-xl text-base font-semibold"
            />
          ) : (
            <h3 className="text-base font-semibold text-foreground">{task.title}</h3>
          )}
          <div className="flex flex-wrap gap-2">
            <TaskStatusBadge status={task.status} size="sm" />
            <TaskPriorityBadge priority={task.priority} size="sm" />
          </div>
        </div>
        <IconButton
          variant="ghost"
          size="sm"
          aria-label={tCommon("aria.closePreview")}
          className="size-8 shrink-0 rounded-lg"
          onClick={onClose}
        >
          <XIcon className="size-4" />
        </IconButton>
      </div>

      <Separator className="bg-border" />

      <div className="space-y-4">
        <div className="space-y-1.5">
          <Label className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            {tCommon("labels.description")}
          </Label>
          {canEdit ? (
            <Textarea
              value={task.description}
              onChange={(e) => onUpdate(task.id, { description: e.target.value })}
              className="min-h-[88px] rounded-xl"
            />
          ) : (
            <p className="text-sm leading-relaxed text-foreground/90">{task.description}</p>
          )}
        </div>

        <PreviewField label={tCommon("labels.recruiter")}>
          {canEdit ? (
            <Select
              value={task.assignedRecruiter}
              onValueChange={(v) => v && onUpdate(task.id, { assignedRecruiter: v })}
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
          ) : (
            <p className="text-sm font-medium text-foreground">{task.assignedRecruiter}</p>
          )}
        </PreviewField>

        <PreviewField label={tCommon("labels.status")}>
          <Select value={task.status} onValueChange={(v) => v && handleStatusChange(v as TaskStatus)}>
            <SelectTrigger className="rounded-xl">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {TASK_STATUSES.map((status) => (
                <SelectItem key={status} value={status}>
                  {tTasks(`status.${status}`)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </PreviewField>

        {canEdit && (
          <PreviewField label={tCommon("labels.priority")}>
            <Select
              value={task.priority}
              onValueChange={(v) => v && onUpdate(task.id, { priority: v as TaskPriority })}
            >
              <SelectTrigger className="rounded-xl">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {TASK_PRIORITIES.map((priority) => (
                  <SelectItem key={priority} value={priority}>
                    {tTasks(`priority.${priority}`)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </PreviewField>
        )}

        <PreviewField label={tCommon("labels.deadline")}>
          {canEdit ? (
            <PositionDatePicker
              value={task.deadline}
              onChange={(v) => onUpdate(task.id, { deadline: v })}
            />
          ) : (
            <p className="inline-flex items-center gap-1.5 text-sm font-medium text-foreground">
              <CalendarIcon className="size-3.5 text-muted-foreground" aria-hidden />
              {formatTaskDeadline(task.deadline)}
            </p>
          )}
        </PreviewField>

        {canEdit && !showRelated ? (
          <Button
            type="button"
            variant="outline"
            className="w-full rounded-xl"
            onClick={() => setShowRelated(true)}
          >
            <PlusIcon className="size-4" aria-hidden />
            {tTasks("drawer.addRelatedObject")}
          </Button>
        ) : null}

        {showRelated ? (
          <div className="space-y-4 rounded-xl border border-border/70 bg-muted/10 p-4">
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-medium text-foreground">{tTasks("drawer.relatedObjects")}</p>
              {canEdit ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="rounded-lg"
                  onClick={clearRelatedObjects}
                >
                  {tTasks("drawer.removeRelated")}
                </Button>
              ) : null}
            </div>

            <PreviewField label={tCommon("labels.candidate")}>
              {canEdit ? (
                <Select
                  value={task.candidateId ?? ""}
                  onValueChange={(value) => {
                    const candidate = candidates.find((entry) => entry.id === value);
                    onUpdate(task.id, {
                      candidateId: value || undefined,
                      candidateName: candidate?.fullName,
                      position: candidate?.position ?? task.position,
                    });
                  }}
                >
                  <SelectTrigger className="rounded-xl">
                    <SelectValue placeholder={tTasks("drawer.selectCandidateOptional")} />
                  </SelectTrigger>
                  <SelectContent>
                    {candidates.map((candidate) => (
                      <SelectItem key={candidate.id} value={candidate.id}>
                        {candidate.fullName}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : task.candidateName && task.candidateId ? (
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium text-foreground">{task.candidateName}</span>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-7 rounded-lg px-2 text-xs"
                    render={<Link href={ROUTES.CANDIDATE(task.candidateId)} />}
                  >
                    <ExternalLinkIcon className="size-3" aria-hidden />
                    {tCommon("actions.view")}
                  </Button>
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">—</p>
              )}
            </PreviewField>

            <PreviewField label={tCommon("labels.position")}>
              {canEdit ? (
                <Select
                  value={task.vacancyId ?? ""}
                  onValueChange={(value) => {
                    const vacancy = positions.find((entry) => entry.id === value);
                    onUpdate(task.id, {
                      vacancyId: value || undefined,
                      vacancyName: vacancy?.name,
                      position: vacancy?.name ?? task.position,
                    });
                  }}
                >
                  <SelectTrigger className="rounded-xl">
                    <SelectValue placeholder={tTasks("drawer.selectVacancyOptional")} />
                  </SelectTrigger>
                  <SelectContent>
                    {positions.map((position) => (
                      <SelectItem key={position.id} value={position.id}>
                        {position.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : (
                <p className="text-sm font-medium text-foreground">
                  {task.vacancyName ?? task.position ?? "—"}
                </p>
              )}
            </PreviewField>

            <PreviewField label={tCommon("labels.department")}>
              {canEdit ? (
                <Select
                  value={task.department ?? ""}
                  onValueChange={(value) => onUpdate(task.id, { department: value || undefined })}
                >
                  <SelectTrigger className="rounded-xl">
                    <SelectValue placeholder={tTasks("drawer.selectDepartmentOptional")} />
                  </SelectTrigger>
                  <SelectContent>
                    {departments.map((entry) => (
                      <SelectItem key={entry.id} value={entry.name}>
                        {entry.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : (
                <p className="text-sm font-medium text-foreground">{task.department ?? "—"}</p>
              )}
            </PreviewField>
          </div>
        ) : null}
      </div>

      <div>
        <h4 className="mb-3 text-xs font-medium uppercase tracking-wide text-muted-foreground">
          {tCommon("labels.timeline")}
        </h4>
        <ul className="space-y-3">
          {task.timeline.map((event) => (
            <li
              key={event.id}
              className="relative border-l-2 border-border/80 pl-4 pb-1"
            >
              <p className="text-sm font-medium text-foreground">{event.title}</p>
              <p className="mt-0.5 text-xs text-muted-foreground">{event.description}</p>
              <span className="mt-1 inline-flex items-center gap-1 text-[10px] text-muted-foreground">
                <ClockIcon className="size-3" aria-hidden />
                {format(parseISO(event.date), "MMM d, yyyy · HH:mm")}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function PreviewField({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
        {label}
      </Label>
      {children}
    </div>
  );
}

function TaskPreview({
  task,
  permissions,
  onClose,
  onUpdate,
  onComplete,
  className,
}: TaskPreviewProps) {
  const t = useTranslations("tasks");
  const prefersReducedMotion = useReducedMotion();

  return (
    <AnimatePresence mode="wait">
      {task && (
        <motion.aside
          key={task.id}
          initial={prefersReducedMotion ? false : { opacity: 0, x: 16 }}
          animate={{ opacity: 1, x: 0 }}
          exit={prefersReducedMotion ? undefined : { opacity: 0, x: 16 }}
          transition={{ duration: 0.2 }}
          className={cn(
            "hidden w-[360px] shrink-0 rounded-2xl border border-border/80 bg-card/80 p-5 backdrop-blur-sm xl:block",
            className
          )}
          aria-label={t("aria.preview")}
        >
          <TaskPreviewContent
            task={task}
            permissions={permissions}
            onClose={onClose}
            onUpdate={onUpdate}
            onComplete={onComplete}
          />
        </motion.aside>
      )}
    </AnimatePresence>
  );
}

export { TaskPreview, TaskPreviewContent };
