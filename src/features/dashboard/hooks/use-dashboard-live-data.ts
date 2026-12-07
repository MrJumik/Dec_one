"use client";

import { useMemo } from "react";
import { formatDistanceToNow } from "date-fns";

import type { PipelineStage } from "@/components/shared/status-badge";
import type { RiskLevel } from "@/lib/design-tokens";
import { useActivityFeedStore } from "@/features/activity-feed/stores/activity-feed.store";
import type { ActivityFeedEvent } from "@/features/activity-feed/types/activity-feed.types";
import { useCandidatesList } from "@/features/candidates/hooks/use-candidates";
import type { Candidate, CandidateStage } from "@/features/candidates/types/candidate.types";
import type {
  ActivityEntry,
  AttentionItem,
  FunnelStage,
  HiringProgressVacancy,
  OpenVacancyItem,
  PipelineStageSummary,
  RecentCandidate,
  SecurityCheckQueueItem,
  UpcomingInterview,
} from "@/features/dashboard/types/dashboard.types";
import { useScopedPositions } from "@/features/positions/hooks/use-scoped-positions";
import { useScopedTasks } from "@/features/tasks/hooks/use-scoped-tasks";
import { useWorkflowStatistics } from "@/features/workflow/hooks/use-workflow-statistics";
import { getStableTimeLabel } from "@/hooks/use-relative-time-label";
import { useMounted } from "@/hooks/use-mounted";

const STAGE_COLORS: Record<CandidateStage, string> = {
  created: "#94A3B8",
  applied: "#3B82F6",
  interview: "#A855F7",
  hm_interview: "#06B6D4",
  security_check: "#F59E0B",
  offer: "#FF5A1F",
  onboarding: "#14B8A6",
  hired: "#22C55E",
  rejected: "#64748B",
};

const STAGE_LABELS: Record<CandidateStage, string> = {
  created: "Found",
  applied: "Shortlisted",
  interview: "Interview",
  hm_interview: "HM Interview",
  security_check: "Security Check",
  offer: "Job Offer",
  onboarding: "Onboarding",
  hired: "Hired",
  rejected: "Rejected",
};

function mapStageToPipelineStage(stage: CandidateStage): PipelineStage {
  const mapping: Record<CandidateStage, PipelineStage> = {
    created: "new",
    applied: "new",
    interview: "screening",
    hm_interview: "onsite",
    security_check: "technical",
    offer: "offer",
    onboarding: "offer",
    hired: "hired",
    rejected: "rejected",
  };

  return mapping[stage];
}

function mapRisk(risk: Candidate["risk"]): RiskLevel {
  if (risk === "high") return "high";
  if (risk === "moderate") return "medium";
  return "low";
}

function toRecentCandidate(candidate: Candidate, useRelativeTime: boolean): RecentCandidate {
  return {
    id: candidate.id,
    name: candidate.fullName,
    initials: candidate.initials,
    position: candidate.position,
    status: mapStageToPipelineStage(candidate.stage),
    risk: mapRisk(candidate.risk),
    time: useRelativeTime
      ? formatDistanceToNow(new Date(candidate.createdAt), { addSuffix: true })
      : getStableTimeLabel(candidate.createdAt),
    avatarColor: candidate.avatarColor,
    avatarDataUrl: candidate.avatarDataUrl,
    avatarUrl: candidate.avatarUrl,
  };
}

function toSecurityQueueItem(
  candidate: Candidate,
  useRelativeTime: boolean
): SecurityCheckQueueItem {
  const createdAt = candidate.automation.securityCheck.createdAt ?? candidate.createdAt;
  const waitingDays = useRelativeTime
    ? Math.max(
        1,
        Math.floor((Date.now() - new Date(createdAt).getTime()) / (1000 * 60 * 60 * 24))
      )
    : 1;

  return {
    id: candidate.id,
    candidateName: candidate.fullName,
    position: candidate.position,
    waitingDays,
    status:
      waitingDays >= 10
        ? "escalated"
        : candidate.automation.securityCheck.status === "created"
          ? "in_review"
          : "pending",
  };
}

function toActivityEntry(event: ActivityFeedEvent, useRelativeTime: boolean): ActivityEntry {
  return {
    id: event.id,
    type:
      event.type === "candidate_created"
        ? "candidate_created"
        : event.type === "task_completed"
          ? "interview_scheduled"
          : event.type === "security_check_approved"
            ? "sb_approved"
            : event.type === "security_check_started"
              ? "sb_started"
              : event.type === "candidate_hired"
                ? "offer_sent"
                : "candidate_created",
    title: event.action,
    description: event.target,
    time: useRelativeTime
      ? formatDistanceToNow(new Date(event.timestamp), { addSuffix: true })
      : getStableTimeLabel(event.timestamp),
    timestamp: event.timestamp,
    actor: event.userName,
  };
}

export function useDashboardLiveData(recruiterName?: string) {
  const mounted = useMounted();
  const useRelativeTime = mounted;
  const { candidates } = useCandidatesList();
  const positions = useScopedPositions();
  const tasks = useScopedTasks();
  const events = useActivityFeedStore((state) => state.events);
  const statistics = useWorkflowStatistics();

  return useMemo(() => {
    const scopedCandidates = recruiterName
      ? candidates.filter((candidate) => candidate.recruiter === recruiterName)
      : candidates;

    const newCandidates = scopedCandidates
      .filter((candidate) => candidate.poolStatus === "new")
      .slice(0, 5)
      .map((candidate) => toRecentCandidate(candidate, useRelativeTime));

    const hotCandidates = scopedCandidates
      .filter(
        (candidate) =>
          candidate.risk === "high" ||
          candidate.stage === "offer" ||
          candidate.stage === "security_check"
      )
      .slice(0, 5)
      .map((candidate) => toRecentCandidate(candidate, useRelativeTime));

    const securityCheckQueue: SecurityCheckQueueItem[] = candidates
      .filter(
        (candidate) =>
          candidate.stage === "security_check" &&
          candidate.automation.securityCheck.status !== "approved"
      )
      .slice(0, 6)
      .map((candidate) => toSecurityQueueItem(candidate, useRelativeTime));

    const hiringProgress: HiringProgressVacancy[] = statistics.hiringProgress;

    const funnelStages: FunnelStage[] = (
      Object.keys(statistics.pipelineByStage) as CandidateStage[]
    ).map((stage) => ({
      id: stage,
      label: STAGE_LABELS[stage],
      count: statistics.pipelineByStage[stage],
      percentage:
        statistics.totalCandidates > 0
          ? Math.round((statistics.pipelineByStage[stage] / statistics.totalCandidates) * 100)
          : 0,
      color: STAGE_COLORS[stage],
    }));

    const myPipelineStages: PipelineStageSummary[] = (
      [
        "applied",
        "interview",
        "hm_interview",
        "security_check",
        "offer",
        "onboarding",
        "hired",
      ] as CandidateStage[]
    ).map((stage) => ({
      id: stage,
      label: STAGE_LABELS[stage],
      count: scopedCandidates.filter((candidate) => candidate.stage === stage).length,
      color: STAGE_COLORS[stage],
    }));

    const openVacancies: OpenVacancyItem[] = positions
      .filter((position) => position.status === "active" || position.status === "paused")
      .slice(0, 6)
      .map((position) => ({
        id: position.id,
        position: position.name,
        department: position.department,
        daysOpen: useRelativeTime
          ? Math.max(
              1,
              Math.floor(
                (Date.now() - new Date(position.deadline).getTime()) / (1000 * 60 * 60 * 24)
              )
            )
          : 1,
        candidates: candidates.filter((candidate) => candidate.position === position.name).length,
        priority:
          position.priority === "critical"
            ? "urgent"
            : position.priority === "high"
              ? "high"
              : position.priority === "medium"
                ? "medium"
                : "low",
      }));

    const needAttention: AttentionItem[] = [
      ...candidates
        .filter(
          (candidate) =>
            candidate.stage === "security_check" &&
            candidate.automation.securityCheck.status === "created"
        )
        .slice(0, 2)
        .map((candidate) => ({
          id: `sec-${candidate.id}`,
          title: "Security check in progress",
          description: `${candidate.fullName} is awaiting security clearance.`,
        })),
      ...tasks
        .filter((task) => task.status !== "done" && task.priority === "critical")
        .slice(0, 2)
        .map((task) => ({
          id: `task-${task.id}`,
          title: "Urgent task pending",
          description: task.title,
        })),
    ].slice(0, 4);

    const todaysInterviews: UpcomingInterview[] = scopedCandidates
      .filter((candidate) => candidate.stage === "interview")
      .slice(0, 4)
      .map((candidate, index) => ({
        id: candidate.id,
        time: `${10 + index}:00 AM`,
        candidateName: candidate.fullName,
        position: candidate.position,
        interviewType: "Interview",
        status: index === 0 ? "completed" : index === 1 ? "in_progress" : "scheduled",
      }));

    const recentActivity = events.slice(0, 5).map((event) => toActivityEntry(event, useRelativeTime));
    const teamActivity = events.slice(5, 10).map((event) => toActivityEntry(event, useRelativeTime));

    return {
      statistics,
      newCandidates,
      hotCandidates,
      securityCheckQueue,
      hiringProgress,
      funnelStages,
      myPipelineStages,
      openVacancies,
      needAttention,
      todaysInterviews,
      recentActivity,
      teamActivity: teamActivity.length > 0 ? teamActivity : recentActivity,
    };
  }, [candidates, events, positions, recruiterName, statistics, tasks, useRelativeTime]);
}
