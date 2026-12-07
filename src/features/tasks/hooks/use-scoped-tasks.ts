"use client";

import { useTasksStore } from "@/features/tasks/stores/tasks.store";
import { taskToScopeSubject } from "@/features/tasks/utils/task-scope";
import { useScopedList } from "@/lib/access-control/hooks";

export function useScopedTasks() {
  const tasks = useTasksStore((state) => state.tasks);

  return useScopedList(tasks, "tasks", taskToScopeSubject);
}
