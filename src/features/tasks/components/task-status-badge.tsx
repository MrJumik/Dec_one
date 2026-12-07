"use client";

import { useTranslations } from "next-intl";

import { Badge } from "@/components/ui/badge";
import type { TaskStatus } from "@/features/tasks/types/task.types";
import { cn } from "@/lib/utils";

const statusConfig: Record<TaskStatus, string> = {
  todo: "border-muted-foreground/30 bg-muted/30 text-muted-foreground",
  in_progress: "border-info/30 bg-info/15 text-info",
  done: "border-success/30 bg-success/15 text-success",
  cancelled: "border-destructive/30 bg-destructive/15 text-destructive",
};

interface TaskStatusBadgeProps {
  status: TaskStatus;
  size?: "default" | "sm" | "lg";
  className?: string;
}

function TaskStatusBadge({ status, size = "default", className }: TaskStatusBadgeProps) {
  const t = useTranslations("tasks.status");

  return (
    <Badge
      variant="outline"
      size={size}
      className={cn("font-medium", statusConfig[status], className)}
    >
      {t(status)}
    </Badge>
  );
}

export { TaskStatusBadge, statusConfig as taskStatusConfig };
