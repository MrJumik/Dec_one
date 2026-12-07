import { isBefore, parseISO, startOfDay } from "date-fns";

import type { Task, TaskStatus } from "@/features/tasks/types/task.types";

export type TaskTab = "all" | "active" | "completed" | "overdue" | "team";

export function isActiveTaskStatus(status: TaskStatus): boolean {
  return status === "todo" || status === "in_progress";
}

export function isOverdueTask(task: Task, referenceDate = new Date()): boolean {
  if (task.status === "done") {
    return false;
  }

  const today = startOfDay(referenceDate);
  const deadline = startOfDay(parseISO(`${task.deadline}T00:00:00`));
  return isBefore(deadline, today);
}

export function filterTasksByTab(tasks: Task[], tab: TaskTab): Task[] {
  switch (tab) {
    case "active":
      return tasks.filter((task) => isActiveTaskStatus(task.status));
    case "completed":
      return tasks.filter((task) => task.status === "done");
    case "overdue":
      return tasks.filter((task) => isOverdueTask(task));
    case "team":
    case "all":
    default:
      return tasks;
  }
}

export function groupTasksByRecruiter(tasks: Task[]): Record<string, Task[]> {
  return tasks.reduce<Record<string, Task[]>>((groups, task) => {
    const recruiter = task.assignedRecruiter;
    if (!groups[recruiter]) {
      groups[recruiter] = [];
    }
    groups[recruiter].push(task);
    return groups;
  }, {});
}

export function getActiveTasksForDashboard(tasks: Task[]): Task[] {
  return tasks.filter((task) => isActiveTaskStatus(task.status));
}

export function getTaskTabCounts(tasks: Task[]): Record<Exclude<TaskTab, "team">, number> {
  return {
    all: tasks.length,
    active: filterTasksByTab(tasks, "active").length,
    completed: filterTasksByTab(tasks, "completed").length,
    overdue: filterTasksByTab(tasks, "overdue").length,
  };
}
