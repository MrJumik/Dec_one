"use client";

import { useTranslations } from "next-intl";

import { Badge } from "@/components/ui/badge";
import type { TaskPriority } from "@/features/tasks/types/task.types";
import { cn } from "@/lib/utils";

const priorityConfig: Record<TaskPriority, string> = {
  critical: "border-destructive/30 bg-destructive/15 text-destructive",
  high: "border-primary/30 bg-primary/15 text-primary",
  medium: "border-warning/30 bg-warning/15 text-warning",
  low: "border-muted-foreground/30 bg-muted/30 text-muted-foreground",
};

interface TaskPriorityBadgeProps {
  priority: TaskPriority;
  size?: "default" | "sm" | "lg";
  className?: string;
}

function TaskPriorityBadge({ priority, size = "default", className }: TaskPriorityBadgeProps) {
  const t = useTranslations("tasks.priority");

  return (
    <Badge
      variant="outline"
      size={size}
      className={cn("font-medium", priorityConfig[priority], className)}
    >
      {t(priority)}
    </Badge>
  );
}

export { TaskPriorityBadge, priorityConfig as taskPriorityConfig };
