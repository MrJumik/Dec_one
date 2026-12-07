"use client";

import { motion, useReducedMotion } from "framer-motion";
import { ClockIcon } from "lucide-react";
import { useTranslations } from "next-intl";

import { PriorityBadge } from "@/components/shared/priority-badge";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import type { DashboardTask, TaskStatus } from "@/features/dashboard/types/dashboard.types";
import { cn } from "@/lib/utils";

const statusVariants: Record<
  TaskStatus,
  { variant: "secondary" | "default" | "info" | "success" }
> = {
  pending: { variant: "secondary" },
  in_progress: { variant: "default" },
  scheduled: { variant: "info" },
  completed: { variant: "success" },
};

interface TaskCardProps {
  task: DashboardTask;
  checked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
}

function TaskCard({ task, checked = false, onCheckedChange }: TaskCardProps) {
  const prefersReducedMotion = useReducedMotion();
  const tStatus = useTranslations("dashboard.taskStatus");
  const tCommon = useTranslations("common");
  const status = statusVariants[task.status];

  return (
    <motion.div
      whileHover={prefersReducedMotion ? undefined : { y: -1 }}
      transition={{ duration: 0.15 }}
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
          <PriorityBadge priority={task.priority} size="sm" />
        </div>

        {task.candidateName && (
          <p className="text-xs text-muted-foreground">
            {tCommon("labels.candidate")}:{" "}
            <span className="font-medium text-foreground">{task.candidateName}</span>
          </p>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2">
          <Badge variant={status.variant} size="sm">
            {tStatus(task.status)}
          </Badge>
          <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
            <ClockIcon className="size-3 shrink-0" aria-hidden />
            {task.deadline}
          </span>
        </div>
      </div>
    </motion.div>
  );
}

export { TaskCard };
