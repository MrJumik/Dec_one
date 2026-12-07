"use client";

import { useTranslations } from "next-intl";

import { TaskCard } from "@/features/tasks/components/task-card";
import type { TaskPermissions } from "@/features/tasks/hooks/use-task-permissions";
import type { Task } from "@/features/tasks/types/task.types";
import { groupTasksByRecruiter } from "@/features/tasks/utils/task-filters";

interface TeamTasksViewProps {
  tasks: Task[];
  permissions: TaskPermissions;
  selectedTaskId?: string;
  completingTaskId?: string | null;
  onSelect: (task: Task) => void;
  onComplete?: (task: Task) => void;
}

function TeamTasksView({
  tasks,
  permissions,
  selectedTaskId,
  completingTaskId,
  onSelect,
  onComplete,
}: TeamTasksViewProps) {
  const t = useTranslations("tasks");
  const grouped = groupTasksByRecruiter(tasks);
  const recruiters = Object.keys(grouped).sort();

  if (recruiters.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border py-16 text-center">
        <p className="text-sm font-medium text-foreground">{t("empty.teamTitle")}</p>
        <p className="mt-1 text-xs text-muted-foreground">{t("empty.teamDescription")}</p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {recruiters.map((recruiter) => (
        <section key={recruiter} className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-sm font-semibold text-foreground">{recruiter}</h3>
            <span className="text-xs text-muted-foreground">
              {t("team.taskCount", { count: grouped[recruiter].length })}
            </span>
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-2">
            {grouped[recruiter].map((task, index) => (
              <TaskCard
                key={task.id}
                task={task}
                index={index}
                isSelected={selectedTaskId === task.id}
                isCompleting={completingTaskId === task.id}
                showCompleteAction
                permissions={permissions}
                onSelect={onSelect}
                onComplete={onComplete}
              />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

export { TeamTasksView };
