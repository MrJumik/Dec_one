"use client";

import { useCallback, useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowRightIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { ActivityItem } from "@/features/dashboard/components/activity-item";
import { AdminSummaryGrid } from "@/features/dashboard/components/admin-summary-grid";
import { CandidateMiniCard } from "@/features/dashboard/components/candidate-mini-card";
import { DashboardQuickActions } from "@/features/dashboard/components/dashboard-quick-actions";
import { DashboardSection } from "@/features/dashboard/components/dashboard-section";
import { DashboardStatCard } from "@/features/dashboard/components/dashboard-stat-card";
import { DashboardTaskCard } from "@/features/dashboard/components/dashboard-task-card";
import { HiringProgressList } from "@/features/dashboard/components/hiring-progress-list";
import { IntegrationsStatusList } from "@/features/dashboard/components/integrations-status-list";
import { MyPipelineSummary } from "@/features/dashboard/components/my-pipeline-summary";
import { NeedAttentionCard } from "@/features/dashboard/components/need-attention-card";
import { OpenVacanciesList } from "@/features/dashboard/components/open-vacancies-list";
import { RecruiterWorkloadList } from "@/features/dashboard/components/recruiter-workload-list";
import { RecruitmentFunnel } from "@/features/dashboard/components/recruitment-funnel";
import { SecurityCheckQueueList } from "@/features/dashboard/components/security-check-queue-list";
import { TeamPerformanceGrid } from "@/features/dashboard/components/team-performance-grid";
import { TodaysInterviewsList } from "@/features/dashboard/components/todays-interviews-list";
import { getWidgetDefinition } from "@/features/dashboard/constants/role-dashboard-config";
import { useDashboardLiveData } from "@/features/dashboard/hooks/use-dashboard-live-data";
import {
  ADMIN_SUMMARY_METRICS,
  INTEGRATION_STATUS,
  SYSTEM_OVERVIEW_STATS,
} from "@/features/dashboard/constants/mock-data";
import type { Role } from "@/features/auth/types/auth.types";
import { usePositionsMetaStore } from "@/features/positions/stores/positions-meta.store";
import { useScopedTasks } from "@/features/tasks/hooks/use-scoped-tasks";
import { useTaskPermissions } from "@/features/tasks/hooks/use-task-permissions";
import { getActiveTasksForDashboard } from "@/features/tasks/utils/task-filters";
import { useUsersStore } from "@/features/users/stores/users.store";
import { useWorkflowActions } from "@/features/workflow/hooks/use-workflow-actions";
import { useWorkflowStatistics } from "@/features/workflow/hooks/use-workflow-statistics";
import type { DashboardWidgetId } from "@/features/profile/types/profile.types";
import { ROUTES } from "@/lib/constants/routes";
import { fadeInScale } from "@/lib/motion/presets";

interface DashboardWidgetRendererProps {
  role: Role;
  widgetId: DashboardWidgetId;
  dimmed?: boolean;
}

function DashboardWidgetRenderer({ role, widgetId, dimmed = false }: DashboardWidgetRendererProps) {
  const t = useTranslations("dashboard.sections");
  const tCommon = useTranslations("common.actions");
  const tTasks = useTranslations("tasks.toast");
  const prefersReducedMotion = useReducedMotion();
  const permissions = useTaskPermissions();
  const tasks = useScopedTasks();
  const users = useUsersStore((state) => state.users);
  const departments = usePositionsMetaStore((state) => state.departments);
  const { completeTask } = useWorkflowActions();
  const statistics = useWorkflowStatistics();
  const liveData = useDashboardLiveData(
    permissions.canEditAll ? undefined : permissions.userName
  );
  const [completingTaskId, setCompletingTaskId] = useState<string | null>(null);

  const recruiterWorkload = statistics.recruiterWorkload;
  const teamPerformanceMetrics = statistics.teamPerformance;

  const definition = getWidgetDefinition(role, widgetId);
  const messageKey = definition?.messageKey ?? widgetId;

  const todaysTasks = useMemo(
    () => getActiveTasksForDashboard(tasks).slice(0, 6),
    [tasks]
  );

  const handleTaskComplete = useCallback(
    async (taskId: string, taskTitle: string) => {
      setCompletingTaskId(taskId);
      await new Promise((resolve) => setTimeout(resolve, prefersReducedMotion ? 0 : 260));
      completeTask(taskId);
      setCompletingTaskId(null);
      toast.success(tTasks("completedNamed", { title: taskTitle }));
    },
    [completeTask, prefersReducedMotion, tTasks]
  );

  const recentActivity = liveData.recentActivity;
  const teamActivity = liveData.teamActivity;

  const systemOverviewStats = useMemo(
    () =>
      SYSTEM_OVERVIEW_STATS.map((stat) => {
        if (stat.id === "candidates") {
          return {
            ...stat,
            value: statistics.totalCandidates,
            description: `${statistics.activeCandidates} active · ${statistics.newCandidates} new`,
            trend: {
              value: `${statistics.newCandidatesThisWeek} this week`,
              direction: statistics.newCandidatesThisWeek > 0 ? ("up" as const) : ("neutral" as const),
            },
          };
        }
        if (stat.id === "vacancies") {
          return {
            ...stat,
            value: statistics.activeVacancies,
            description: `${statistics.closedVacancies} closed`,
            trend: {
              value: `${statistics.openVacancies} open`,
              direction: "neutral" as const,
            },
          };
        }
        if (stat.id === "tasks") {
          return {
            ...stat,
            value: statistics.openTasks,
            description: `${statistics.completedTasks} completed`,
            trend: {
              value: `${statistics.overdueTasks} overdue`,
              direction: statistics.overdueTasks > 0 ? ("down" as const) : ("neutral" as const),
            },
          };
        }
        if (stat.id === "users") {
          return { ...stat, value: users.length };
        }
        if (stat.id === "departments") {
          return { ...stat, value: departments.length };
        }
        if (stat.id === "statistics") {
          return {
            ...stat,
            value: statistics.hiresThisMonth,
            description: `${statistics.hiredCandidates} total hires`,
            trend: {
              value: `${statistics.rejectedCandidates} rejected`,
              direction: "neutral" as const,
            },
          };
        }
        return stat;
      }),
    [
      departments.length,
      statistics.activeCandidates,
      statistics.activeVacancies,
      statistics.closedVacancies,
      statistics.completedTasks,
      statistics.hiredCandidates,
      statistics.hiresThisMonth,
      statistics.newCandidates,
      statistics.newCandidatesThisWeek,
      statistics.openTasks,
      statistics.openVacancies,
      statistics.overdueTasks,
      statistics.rejectedCandidates,
      statistics.totalCandidates,
      users.length,
    ]
  );

  const liveAdminMetrics = useMemo(
    () =>
      ADMIN_SUMMARY_METRICS.map((metric) => {
        if (metric.id === "users") return { ...metric, value: users.length };
        if (metric.id === "departments") return { ...metric, value: departments.length };
        if (metric.id === "vacancies") return { ...metric, value: statistics.activeVacancies };
        if (metric.id === "candidates") return { ...metric, value: statistics.totalCandidates };
        if (metric.id === "tasks") return { ...metric, value: statistics.openTasks };
        return metric;
      }),
    [
      departments.length,
      statistics.activeVacancies,
      statistics.openTasks,
      statistics.totalCandidates,
      users.length,
    ]
  );

  const adminMetricById = useCallback(
    (id: string) => liveAdminMetrics.filter((metric) => metric.id === id),
    [liveAdminMetrics]
  );

  const content = (() => {
    switch (widgetId) {
      case "quick-actions":
        return <DashboardQuickActions />;

      case "todays-tasks":
        return todaysTasks.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border px-4 py-8 text-center text-sm text-muted-foreground">
            {t("empty.noTasks")}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            <AnimatePresence mode="popLayout">
              {todaysTasks.map((task) => (
                <DashboardTaskCard
                  key={task.id}
                  task={task}
                  isCompleting={completingTaskId === task.id}
                  onCheckedChange={(checked) => {
                    if (checked) {
                      void handleTaskComplete(task.id, task.title);
                    }
                  }}
                />
              ))}
            </AnimatePresence>
          </div>
        );

      case "todays-interviews":
        return <TodaysInterviewsList interviews={liveData.todaysInterviews} />;

      case "my-pipeline":
        return <MyPipelineSummary stages={liveData.myPipelineStages} />;

      case "hiring-progress":
        return <HiringProgressList vacancies={liveData.hiringProgress} />;

      case "new-candidates":
        return (
          <div className="space-y-1">
            {liveData.newCandidates.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border px-4 py-6 text-center text-sm text-muted-foreground">
                {t("empty.noTasks")}
              </div>
            ) : (
              liveData.newCandidates.map((candidate) => (
                <CandidateMiniCard key={candidate.id} candidate={candidate} />
              ))
            )}
          </div>
        );

      case "hot-candidates":
        return (
          <div className="space-y-1">
            {liveData.hotCandidates.map((candidate) => (
              <CandidateMiniCard key={candidate.id} candidate={candidate} />
            ))}
          </div>
        );

      case "security-check-queue":
        return <SecurityCheckQueueList items={liveData.securityCheckQueue} />;

      case "recent-activity":
        return (
          <div className="max-w-2xl">
            {recentActivity.map((activity, index) => (
              <ActivityItem
                key={activity.id}
                activity={activity}
                isLast={index === recentActivity.length - 1}
              />
            ))}
          </div>
        );

      case "team-performance":
        return <TeamPerformanceGrid metrics={teamPerformanceMetrics} />;

      case "recruiter-workload":
        return <RecruiterWorkloadList items={recruiterWorkload} />;

      case "hiring-funnel":
        return <RecruitmentFunnel stages={liveData.funnelStages} />;

      case "open-vacancies":
        return <OpenVacanciesList vacancies={liveData.openVacancies} />;

      case "tasks-attention":
        return <NeedAttentionCard items={liveData.needAttention} />;

      case "team-activity":
        return (
          <div className="max-w-2xl">
            {teamActivity.map((activity, index) => (
              <ActivityItem
                key={activity.id}
                activity={activity}
                isLast={index === teamActivity.length - 1}
              />
            ))}
          </div>
        );

      case "system-overview":
        return (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
            {systemOverviewStats.map((stat) => (
              <DashboardStatCard key={stat.id} stat={stat} />
            ))}
          </div>
        );

      case "users-overview":
        return <AdminSummaryGrid metrics={adminMetricById("users")} />;

      case "departments-overview":
        return <AdminSummaryGrid metrics={adminMetricById("departments")} />;

      case "vacancies-overview":
        return <AdminSummaryGrid metrics={adminMetricById("vacancies")} />;

      case "candidates-overview":
        return <AdminSummaryGrid metrics={adminMetricById("candidates")} />;

      case "tasks-overview":
        return <AdminSummaryGrid metrics={adminMetricById("tasks")} />;

      case "integrations-overview":
        return <IntegrationsStatusList integrations={INTEGRATION_STATUS} />;

      case "latest-activity":
        return (
          <div className="max-w-2xl">
            {recentActivity.map((activity, index) => (
              <ActivityItem
                key={activity.id}
                activity={activity}
                isLast={index === recentActivity.length - 1}
              />
            ))}
          </div>
        );

      default:
        return null;
    }
  })();

  if (widgetId === "quick-actions") {
    return (
      <motion.div
        layout
        initial={prefersReducedMotion ? false : "initial"}
        animate={prefersReducedMotion ? undefined : "animate"}
        exit={prefersReducedMotion ? undefined : "exit"}
        variants={fadeInScale}
        className={dimmed ? "opacity-45 grayscale-[0.2]" : undefined}
      >
        <DashboardSection title={t(`${messageKey}.title`)} description={t(`${messageKey}.description`)}>
          {content}
        </DashboardSection>
      </motion.div>
    );
  }

  const viewAllHref =
    widgetId === "new-candidates" || widgetId === "hot-candidates"
      ? ROUTES.CANDIDATES
      : widgetId === "recent-activity" || widgetId === "team-activity" || widgetId === "latest-activity"
        ? ROUTES.ACTIVITY
        : widgetId === "open-vacancies" || widgetId === "hiring-progress"
          ? ROUTES.POSITIONS
          : widgetId === "tasks-attention" || widgetId === "todays-tasks"
            ? ROUTES.TASKS
            : null;

  const sectionClassName =
    widgetId === "tasks-attention" ? "border-warning/30 bg-warning/[0.03]" : undefined;

  return (
    <motion.div
      layout
      initial={prefersReducedMotion ? false : "initial"}
      animate={prefersReducedMotion ? undefined : "animate"}
      exit={prefersReducedMotion ? undefined : "exit"}
      variants={fadeInScale}
      className={dimmed ? "opacity-45 grayscale-[0.2]" : undefined}
    >
      <DashboardSection
        title={t(`${messageKey}.title`)}
        description={
          widgetId === "tasks-attention"
            ? t(`${messageKey}.description`, { count: liveData.needAttention.length })
            : t(`${messageKey}.description`)
        }
        className={sectionClassName}
        action={
          viewAllHref ? (
            <Button variant="ghost" size="sm" className="rounded-lg" render={<Link href={viewAllHref} />}>
              {tCommon("viewAll")}
              <ArrowRightIcon className="size-4" aria-hidden />
            </Button>
          ) : undefined
        }
      >
        {content}
      </DashboardSection>
    </motion.div>
  );
}

export { DashboardWidgetRenderer };
