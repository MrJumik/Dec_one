"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { PlusIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { TaskCard } from "@/features/tasks/components/task-card";
import { TaskDrawer } from "@/features/tasks/components/task-drawer";
import { TaskPreview, TaskPreviewContent } from "@/features/tasks/components/task-preview";
import { TaskTabs } from "@/features/tasks/components/task-tabs";
import { TeamTasksView } from "@/features/tasks/components/team-tasks-view";
import { useScopedTasks } from "@/features/tasks/hooks/use-scoped-tasks";
import { useTaskPermissions } from "@/features/tasks/hooks/use-task-permissions";
import { useTasksStore } from "@/features/tasks/stores/tasks.store";
import { useWorkflowActions } from "@/features/workflow/hooks/use-workflow-actions";
import type { CreateTaskInput, Task } from "@/features/tasks/types/task.types";
import { createTaskFromInput } from "@/features/tasks/utils/task-helpers";
import {
  filterTasksByTab,
  getTaskTabCounts,
  type TaskTab,
} from "@/features/tasks/utils/task-filters";
import { useMediaQuery } from "@/hooks/use-media-query";
import { fadeIn } from "@/lib/motion/presets";

function TasksPage() {
  const t = useTranslations("tasks");
  const prefersReducedMotion = useReducedMotion();
  const isWide = useMediaQuery("(min-width: 1280px)");
  const permissions = useTaskPermissions();

  const tasks = useScopedTasks();
  const addTask = useTasksStore((state) => state.addTask);
  const updateTask = useTasksStore((state) => state.updateTask);
  const { completeTask } = useWorkflowActions();

  const [activeTab, setActiveTab] = useState<TaskTab>("active");
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [completingTaskId, setCompletingTaskId] = useState<string | null>(null);

  const showTeamTab = permissions.canEditAll;

  const visibleTasks = useMemo(() => tasks, [tasks]);

  const tabCounts = useMemo(() => getTaskTabCounts(visibleTasks), [visibleTasks]);

  const filteredTasks = useMemo(() => {
    if (activeTab === "team") {
      return visibleTasks;
    }

    return filterTasksByTab(visibleTasks, activeTab);
  }, [activeTab, visibleTasks]);

  const selectedFromStore = useMemo(
    () => (selectedTask ? visibleTasks.find((task) => task.id === selectedTask.id) ?? null : null),
    [selectedTask, visibleTasks]
  );

  useEffect(() => {
    if (selectedTask && !visibleTasks.some((task) => task.id === selectedTask.id)) {
      setSelectedTask(null);
    }
  }, [selectedTask, visibleTasks]);

  const handleCreate = useCallback(
    async (input: CreateTaskInput) => {
      await new Promise((resolve) => setTimeout(resolve, 400));
      const task = createTaskFromInput(input);
      addTask(task);
      setSelectedTask(task);
      setActiveTab("active");
      toast.success(t("toast.created"));
    },
    [addTask, t]
  );

  const handleUpdate = useCallback(
    (id: string, updates: Partial<Task>) => {
      if (updates.status === "done") {
        completeTask(id);
        toast.success(t("toast.completed"));
        return;
      }

      updateTask(id, updates);
    },
    [completeTask, t, updateTask]
  );

  const handleComplete = useCallback(
    async (task: Task) => {
      setCompletingTaskId(task.id);
      await new Promise((resolve) => setTimeout(resolve, prefersReducedMotion ? 0 : 280));
      completeTask(task.id);
      setCompletingTaskId(null);

      if (selectedTask?.id === task.id) {
        setSelectedTask(null);
      }

      toast.success(t("toast.completedNamed", { title: task.title }));
    },
    [completeTask, prefersReducedMotion, selectedTask?.id, t]
  );

  return (
    <motion.div
      className="space-y-6"
      initial={prefersReducedMotion ? false : "initial"}
      animate={prefersReducedMotion ? undefined : "animate"}
      variants={fadeIn}
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <h2 className="text-2xl font-bold tracking-tight text-foreground">{t("title")}</h2>
          <p className="text-sm text-muted-foreground">{t("subtitle")}</p>
        </div>
        {permissions.canCreateTasks ? (
          <Button size="sm" className="rounded-xl" onClick={() => setDrawerOpen(true)}>
            <PlusIcon className="size-4" aria-hidden />
            {t("newTask")}
          </Button>
        ) : null}
      </div>

      {permissions.isRecruiter ? (
        <p className="rounded-xl border border-border/60 bg-muted/20 px-4 py-2.5 text-sm text-muted-foreground">
          {t("assignedTo", { name: permissions.userName })}
        </p>
      ) : null}

      <TaskTabs
        activeTab={activeTab}
        onTabChange={setActiveTab}
        counts={tabCounts}
        showTeamTab={showTeamTab}
      />

      <div className="flex items-start gap-5">
        <div className="min-w-0 flex-1">
          {activeTab === "team" && showTeamTab ? (
            <TeamTasksView
              tasks={filteredTasks}
              permissions={permissions}
              selectedTaskId={selectedFromStore?.id}
              completingTaskId={completingTaskId}
              onSelect={setSelectedTask}
              onComplete={(task) => void handleComplete(task)}
            />
          ) : filteredTasks.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border py-16 text-center">
              <p className="text-sm font-medium text-foreground">{t("empty.title")}</p>
              <p className="mt-1 text-xs text-muted-foreground">
                {permissions.canCreateTasks ? t("empty.createHint") : t("empty.filterHint")}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-2">
              <AnimatePresence mode="popLayout">
                {filteredTasks.map((task, index) => (
                  <TaskCard
                    key={task.id}
                    task={task}
                    index={index}
                    isSelected={selectedFromStore?.id === task.id}
                    isCompleting={completingTaskId === task.id}
                    showCompleteAction
                    permissions={permissions}
                    onSelect={setSelectedTask}
                    onComplete={(entry) => void handleComplete(entry)}
                  />
                ))}
              </AnimatePresence>
            </div>
          )}
        </div>

        {isWide ? (
          <TaskPreview
            task={selectedFromStore}
            permissions={permissions}
            onClose={() => setSelectedTask(null)}
            onUpdate={handleUpdate}
            onComplete={(task) => void handleComplete(task)}
          />
        ) : null}
      </div>

      {!isWide ? (
        <Sheet
          open={Boolean(selectedFromStore)}
          onOpenChange={(open) => {
            if (!open) {
              setSelectedTask(null);
            }
          }}
        >
          <SheetContent side="right" className="w-full border-border bg-card sm:max-w-md">
            <SheetHeader className="sr-only">
              <SheetTitle>{t("preview.title")}</SheetTitle>
            </SheetHeader>
            <AnimatePresence mode="wait">
              {selectedFromStore ? (
                <motion.div
                  key={selectedFromStore.id}
                  initial={prefersReducedMotion ? false : { opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="pt-2"
                >
                  <TaskPreviewContent
                    task={selectedFromStore}
                    permissions={permissions}
                    onClose={() => setSelectedTask(null)}
                    onUpdate={handleUpdate}
                    onComplete={(task) => void handleComplete(task)}
                  />
                </motion.div>
              ) : null}
            </AnimatePresence>
          </SheetContent>
        </Sheet>
      ) : null}

      {permissions.canCreateTasks ? (
        <TaskDrawer open={drawerOpen} onOpenChange={setDrawerOpen} onSubmit={handleCreate} />
      ) : null}
    </motion.div>
  );
}

export { TasksPage };
