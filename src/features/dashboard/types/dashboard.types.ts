import type { LucideIcon } from "lucide-react";

import type { PipelineStage } from "@/components/shared/status-badge";
import type { PriorityLevel } from "@/components/shared/priority-badge";
import type { RiskLevel } from "@/lib/design-tokens";

export interface DashboardStat {
  id: string;
  title: string;
  value: number;
  description: string;
  icon: LucideIcon;
  trend: {
    value: string;
    direction: "up" | "down" | "neutral";
  };
  accentClass: string;
  href?: string;
}

export interface FunnelStage {
  id: string;
  label: string;
  count: number;
  percentage: number;
  color: string;
}

export interface RecentCandidate {
  id: string;
  name: string;
  initials: string;
  position: string;
  status: PipelineStage;
  risk: RiskLevel;
  time: string;
  avatarColor: string;
  avatarDataUrl?: string;
  avatarUrl?: string;
}

export type TaskStatus = "pending" | "in_progress" | "scheduled" | "completed";

export interface DashboardTask {
  id: string;
  title: string;
  priority: PriorityLevel;
  status: TaskStatus;
  assignee: string;
  assigneeInitials: string;
  deadline: string;
  candidateName?: string;
}

export interface AttentionItem {
  id: string;
  title: string;
  description: string;
}

export type InterviewStatus = "scheduled" | "in_progress" | "completed" | "cancelled";

export interface UpcomingInterview {
  id: string;
  time: string;
  candidateName: string;
  position: string;
  interviewType: string;
  status: InterviewStatus;
}

export interface HiringProgressVacancy {
  id: string;
  position: string;
  targetHires: number;
  currentHires: number;
}

export interface PipelineStageSummary {
  id: string;
  label: string;
  count: number;
  color: string;
}

export interface RecruiterWorkloadItem {
  id: string;
  name: string;
  initials: string;
  activeCandidates: number;
  openTasks: number;
  interviewsToday: number;
  avatarColor: string;
  assignedApplications?: number;
}

export interface OpenVacancyItem {
  id: string;
  position: string;
  department: string;
  daysOpen: number;
  candidates: number;
  priority: PriorityLevel;
}

export interface TeamPerformanceMetric {
  id: string;
  label: string;
  value: string;
  change: string;
  direction: "up" | "down" | "neutral";
}

export interface AdminSummaryMetric {
  id: string;
  label: string;
  value: number;
  description: string;
  href: string;
}

export interface IntegrationStatusItem {
  id: string;
  name: string;
  status: "connected" | "warning" | "disconnected";
  lastSync: string;
}

export interface SecurityCheckQueueItem {
  id: string;
  candidateName: string;
  position: string;
  waitingDays: number;
  status: "pending" | "in_review" | "escalated";
}

export type ActivityType =
  | "candidate_created"
  | "interview_scheduled"
  | "sb_started"
  | "sb_approved"
  | "offer_sent";

export interface ActivityEntry {
  id: string;
  type: ActivityType;
  title: string;
  description: string;
  time: string;
  timestamp: number;
  actor?: string;
}
