"use client";

import { useTranslations } from "next-intl";

import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import type { TaskTab } from "@/features/tasks/utils/task-filters";
import { cn } from "@/lib/utils";

interface TaskTabsProps {
  activeTab: TaskTab;
  onTabChange: (tab: TaskTab) => void;
  counts: Record<Exclude<TaskTab, "team">, number>;
  showTeamTab?: boolean;
  className?: string;
}

const BASE_TAB_IDS: Exclude<TaskTab, "team">[] = ["all", "active", "completed", "overdue"];

function TaskTabs({
  activeTab,
  onTabChange,
  counts,
  showTeamTab = false,
  className,
}: TaskTabsProps) {
  const t = useTranslations("tasks.tabs");

  return (
    <Tabs
      value={activeTab}
      onValueChange={(value) => onTabChange(value as TaskTab)}
      className={cn("gap-0", className)}
    >
      <TabsList className="h-10 w-full justify-start overflow-x-auto bg-muted/60 p-1 sm:w-auto">
        {BASE_TAB_IDS.map((tabId) => (
          <TabsTrigger key={tabId} value={tabId} className="gap-2 rounded-md px-4">
            {t(tabId)}
            <Badge variant="secondary" className="h-5 min-w-5 px-1.5 text-[10px]">
              {counts[tabId]}
            </Badge>
          </TabsTrigger>
        ))}
        {showTeamTab ? (
          <TabsTrigger value="team" className="rounded-md px-4">
            {t("team")}
          </TabsTrigger>
        ) : null}
      </TabsList>
    </Tabs>
  );
}

export { TaskTabs };
