"use client";

import { motion, useReducedMotion } from "framer-motion";
import { CalendarIcon, CheckCircle2Icon, UserIcon } from "lucide-react";
import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";
import { TaskPriorityBadge } from "@/features/tasks/components/task-priority-badge";
import { TaskStatusBadge } from "@/features/tasks/components/task-status-badge";
import type { TaskPermissions } from "@/features/tasks/hooks/use-task-permissions";
import type { Task } from "@/features/tasks/types/task.types";
import { formatTaskDeadline } from "@/features/tasks/utils/task-helpers";
import { isActiveTaskStatus } from "@/features/tasks/utils/task-filters";
import { cn } from "@/lib/utils";

interface TaskCardProps {
  task: Task;
  isSelected?: boolean;
  isCompleting?: boolean;
  showCompleteAction?: boolean;
  permissions?: TaskPermissions;
  onSelect: (task: Task) => void;
  onComplete?: (task: Task) => void;
  index?: number;
}

function TaskCard({
  task,
  isSelected = false,
  isCompleting = false,
  showCompleteAction = false,
  permissions,
  onSelect,
  onComplete,
  index = 0,
}: TaskCardProps) {
  const tCommon = useTranslations("common.labels");
  const tTasks = useTranslations("tasks.aria");
  const prefersReducedMotion = useReducedMotion();
  const canComplete =
    showCompleteAction &&
    isActiveTaskStatus(task.status) &&
    (permissions?.canEditAll || permissions?.userName === task.assignedRecruiter);

  return (
    <motion.div
      layout
      initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
      animate={
        isCompleting && !prefersReducedMotion
          ? { opacity: 0, scale: 0.96, y: -8 }
          : { opacity: 1, y: 0, scale: 1 }
      }
      exit={prefersReducedMotion ? undefined : { opacity: 0, scale: 0.95, y: -12 }}
      transition={{ delay: index * 0.04, duration: isCompleting ? 0.25 : 0.2 }}
      className={cn(
        "w-full rounded-2xl border border-border/80 bg-card/70 p-5 text-left backdrop-blur-sm transition-colors",
        "hover:border-border hover:bg-card/90 hover:shadow-md",
        isSelected && "border-primary/50 ring-2 ring-primary/20",
        isCompleting && "pointer-events-none"
      )}
    >
      <div className="space-y-4">
        <div className="flex items-start justify-between gap-3">
          <button type="button" onClick={() => onSelect(task)} className="min-w-0 flex-1 text-left">
            <h3 className="text-base font-semibold leading-snug tracking-tight text-foreground">
              {task.title}
            </h3>
          </button>
          <div className="flex items-center gap-2">
            <TaskStatusBadge status={task.status} size="sm" />
            {canComplete ? (
              <Button
                type="button"
                size="icon-sm"
                variant="outline"
                className="rounded-lg"
                aria-label={tTasks("complete", { title: task.title })}
                onClick={(event) => {
                  event.stopPropagation();
                  onComplete?.(task);
                }}
              >
                <CheckCircle2Icon className="size-4 text-success" />
              </Button>
            ) : null}
          </div>
        </div>

        <button type="button" onClick={() => onSelect(task)} className="w-full text-left">
          <div className="grid gap-2 text-sm">
            {task.candidateName ? (
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted-foreground">{tCommon("candidate")}</span>
                <span className="truncate font-medium text-foreground">{task.candidateName}</span>
              </div>
            ) : null}
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1 text-muted-foreground">
                <UserIcon className="size-3.5" aria-hidden />
                {tCommon("recruiter")}
              </span>
              <span className="truncate font-medium text-foreground">{task.assignedRecruiter}</span>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-3">
            <TaskPriorityBadge priority={task.priority} size="sm" />
            <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
              <CalendarIcon className="size-3.5" aria-hidden />
              {formatTaskDeadline(task.deadline)}
            </span>
          </div>
        </button>
      </div>
    </motion.div>
  );
}

export { TaskCard };
