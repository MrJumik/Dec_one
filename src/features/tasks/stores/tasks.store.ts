import { create } from "zustand";
import { persist } from "zustand/middleware";

import type { Task, UpdateTaskInput } from "@/features/tasks/types/task.types";
import { INITIAL_MOCK_TASKS } from "@/features/tasks/utils/task-helpers";
import { STORAGE_KEYS } from "@/lib/storage/storage-keys";
import { clientPersistStorage } from "@/lib/storage/client-persist-storage";

interface TasksStore {
  tasks: Task[];
  getTask: (id: string) => Task | undefined;
  addTask: (task: Task) => void;
  updateTask: (id: string, updates: UpdateTaskInput) => Task | undefined;
  completeTask: (id: string, completedBy: string) => Task | undefined;
}

function appendTaskTimeline(
  task: Task,
  title: string,
  description: string,
  date = new Date().toISOString()
): Task["timeline"] {
  return [
    {
      id: `tl-${Date.now()}`,
      title,
      description,
      date,
    },
    ...task.timeline,
  ];
}

export const useTasksStore = create<TasksStore>()(
  persist(
    (set, get) => ({
      tasks: INITIAL_MOCK_TASKS,

      getTask: (id) => get().tasks.find((task) => task.id === id),

      addTask: (task) => set((state) => ({ tasks: [task, ...state.tasks] })),

      updateTask: (id, updates) => {
        let updatedTask: Task | undefined;

        set((state) => ({
          tasks: state.tasks.map((task) => {
            if (task.id !== id) {
              return task;
            }

            const now = new Date().toISOString();
            const next: Task = {
              ...task,
              ...updates,
              updatedAt: now,
            };

            if (updates.status && updates.status !== task.status) {
              next.timeline = appendTaskTimeline(
                task,
                "Status Updated",
                `Changed from ${task.status.replace("_", " ")} to ${updates.status.replace("_", " ")}`,
                now
              );
            }

            updatedTask = next;
            return next;
          }),
        }));

        return updatedTask;
      },

      completeTask: (id, completedBy) => {
        const task = get().tasks.find((entry) => entry.id === id);
        if (!task || task.status === "done") {
          return undefined;
        }

        const now = new Date().toISOString();
        let completedTask: Task | undefined;

        set((state) => ({
          tasks: state.tasks.map((entry) => {
            if (entry.id !== id) {
              return entry;
            }

            completedTask = {
              ...entry,
              status: "done",
              updatedAt: now,
              timeline: appendTaskTimeline(
                entry,
                "Task Completed",
                `Marked complete by ${completedBy}`,
                now
              ),
            };

            return completedTask;
          }),
        }));

        return completedTask;
      },
    }),
    {
      name: STORAGE_KEYS.TASKS,
      storage: clientPersistStorage,
      skipHydration: true,
      partialize: (state) => ({ tasks: state.tasks }),
    }
  )
);
