"use client";

import { motion, useReducedMotion } from "framer-motion";
import { CalendarIcon, ClockIcon } from "lucide-react";
import { useTranslations } from "next-intl";

import { Checkbox } from "@/components/ui/checkbox";
import { TaskPriorityBadge } from "@/features/tasks/components/task-priority-badge";
import { TaskStatusBadge } from "@/features/tasks/components/task-status-badge";
import type { Task } from "@/features/tasks/types/task.types";
import { formatTaskDeadline } from "@/features/tasks/utils/task-helpers";
import { cn } from "@/lib/utils";

interface DashboardTaskCardProps {
  task: Task;
  checked?: boolean;
  isCompleting?: boolean;
  onCheckedChange?: (checked: boolean) => void;
}

function DashboardTaskCard({
  task,
  checked = false,
  isCompleting = false,
  onCheckedChange,
}: DashboardTaskCardProps) {
  const tCommon = useTranslations("common");
  const prefersReducedMotion = useReducedMotion();

  return (
    <motion.div
      layout
      initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
      animate={
        isCompleting && !prefersReducedMotion
          ? { opacity: 0, scale: 0.96, x: 12 }
          : { opacity: 1, y: 0, scale: 1, x: 0 }
      }
      exit={prefersReducedMotion ? undefined : { opacity: 0, scale: 0.95, x: 12 }}
      transition={{ duration: isCompleting ? 0.25 : 0.15 }}
      whileHover={prefersReducedMotion ? undefined : { y: -1 }}
      className={cn(
        "flex items-start gap-3 rounded-xl border border-border/80 bg-card/60 p-4 transition-colors",
        "hover:border-border hover:bg-card/90",
        checked && "opacity-60"
      )}
    >
      <Checkbox
        checked={checked}
        onCheckedChange={(value) => onCheckedChange?.(value === true)}
        className="mt-0.5"
        aria-label={tCommon("aria.markComplete", { title: task.title })}
      />

      <div className="min-w-0 flex-1 space-y-2.5">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <h3
            className={cn(
              "text-sm font-semibold text-foreground",
              checked && "line-through"
            )}
          >
            {task.title}
          </h3>
          <TaskPriorityBadge priority={task.priority} size="sm" />
        </div>

        <p className="text-xs text-muted-foreground">
          {task.candidateName ? (
            <>
              {tCommon("labels.candidate")}:{" "}
              <span className="font-medium text-foreground">{task.candidateName}</span>
            </>
          ) : (
            <span className="font-medium text-foreground">{task.assignedRecruiter}</span>
          )}
        </p>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <TaskStatusBadge status={task.status} size="sm" />
          <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
            <ClockIcon className="size-3 shrink-0" aria-hidden />
            <CalendarIcon className="size-3 shrink-0" aria-hidden />
            {formatTaskDeadline(task.deadline)}
          </span>
        </div>
      </div>
    </motion.div>
  );
}

export { DashboardTaskCard };
