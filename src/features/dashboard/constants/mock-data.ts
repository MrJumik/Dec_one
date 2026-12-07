import {
  BarChart3Icon,
  BriefcaseIcon,
  Building2Icon,
  CalendarCheckIcon,
  ListTodoIcon,
  UserCogIcon,
  UsersIcon,
} from "lucide-react";

import type {
  ActivityEntry,
  AdminSummaryMetric,
  AttentionItem,
  DashboardStat,
  FunnelStage,
  HiringProgressVacancy,
  IntegrationStatusItem,
  OpenVacancyItem,
  PipelineStageSummary,
  RecentCandidate,
  RecruiterWorkloadItem,
  SecurityCheckQueueItem,
  TeamPerformanceMetric,
  UpcomingInterview,
} from "@/features/dashboard/types/dashboard.types";
import { ROUTES } from "@/lib/constants/routes";

export const DASHBOARD_STATS: DashboardStat[] = [
  {
    id: "candidates",
    title: "Candidates",
    value: 248,
    description: "Active in pipeline",
    icon: UsersIcon,
    trend: { value: "+12 this week", direction: "up" },
    accentClass: "bg-info/15 text-info",
  },
  {
    id: "open-positions",
    title: "Open Positions",
    value: 10,
    description: "Currently hiring",
    icon: BriefcaseIcon,
    trend: { value: "3 critical", direction: "neutral" },
    accentClass: "bg-primary/15 text-primary",
  },
  {
    id: "tasks",
    title: "Tasks",
    value: 12,
    description: "Open recruitment tasks",
    icon: ListTodoIcon,
    trend: { value: "4 due today", direction: "neutral" },
    accentClass: "bg-warning/15 text-warning",
  },
  {
    id: "todays-interviews",
    title: "Today's Interviews",
    value: 5,
    description: "Scheduled for today",
    icon: CalendarCheckIcon,
    trend: { value: "Next at 2:00 PM", direction: "neutral" },
    accentClass: "bg-[#a855f7]/15 text-[#a855f7]",
  },
];

export const SYSTEM_OVERVIEW_STATS: DashboardStat[] = [
  {
    id: "users",
    title: "Users",
    value: 24,
    description: "Active team members",
    icon: UserCogIcon,
    trend: { value: "+2 this month", direction: "up" },
    accentClass: "bg-info/15 text-info",
    href: ROUTES.USERS,
  },
  {
    id: "departments",
    title: "Departments",
    value: 6,
    description: "Organizational units",
    icon: Building2Icon,
    trend: { value: "Stable", direction: "neutral" },
    accentClass: "bg-primary/15 text-primary",
    href: ROUTES.DEPARTMENTS,
  },
  {
    id: "vacancies",
    title: "Vacancies",
    value: 10,
    description: "Open positions",
    icon: BriefcaseIcon,
    trend: { value: "3 urgent", direction: "neutral" },
    accentClass: "bg-warning/15 text-warning",
    href: ROUTES.POSITIONS,
  },
  {
    id: "candidates",
    title: "Candidates",
    value: 248,
    description: "Active in pipeline",
    icon: UsersIcon,
    trend: { value: "+12 this week", direction: "up" },
    accentClass: "bg-info/15 text-info",
    href: ROUTES.CANDIDATES,
  },
  {
    id: "tasks",
    title: "Tasks",
    value: 47,
    description: "Open recruitment tasks",
    icon: ListTodoIcon,
    trend: { value: "12 due today", direction: "neutral" },
    accentClass: "bg-warning/15 text-warning",
    href: ROUTES.TASKS,
  },
  {
    id: "statistics",
    title: "Statistics",
    value: 32,
    description: "Hires this month",
    icon: BarChart3Icon,
    trend: { value: "Live metrics", direction: "neutral" },
    accentClass: "bg-success/15 text-success",
    href: ROUTES.STATISTICS,
  },
];

export const FUNNEL_STAGES: FunnelStage[] = [
  { id: "applied", label: "Applied", count: 248, percentage: 100, color: "#3B82F6" },
  { id: "interview", label: "Interview", count: 86, percentage: 35, color: "#A855F7" },
  {
    id: "security-check",
    label: "Security Check",
    count: 14,
    percentage: 6,
    color: "#F59E0B",
  },
  { id: "offer", label: "Offer", count: 8, percentage: 3, color: "#FF5A1F" },
  { id: "hired", label: "Hired", count: 32, percentage: 13, color: "#22C55E" },
];

export const MY_PIPELINE_STAGES: PipelineStageSummary[] = [
  { id: "new", label: "New", count: 18, color: "#3B82F6" },
  { id: "screening", label: "Screening", count: 12, color: "#6366F1" },
  { id: "interview", label: "Interview", count: 9, color: "#A855F7" },
  { id: "offer", label: "Offer", count: 3, color: "#FF5A1F" },
  { id: "hired", label: "Hired", count: 5, color: "#22C55E" },
];

export const HIRING_PROGRESS_VACANCIES: HiringProgressVacancy[] = [
  { id: "1", position: "Senior Frontend Developer", targetHires: 3, currentHires: 1 },
  { id: "2", position: "Product Manager", targetHires: 2, currentHires: 0 },
  { id: "3", position: "UX Designer", targetHires: 1, currentHires: 1 },
  { id: "4", position: "DevOps Engineer", targetHires: 2, currentHires: 1 },
  { id: "5", position: "Data Analyst", targetHires: 1, currentHires: 0 },
];

export const HOT_CANDIDATES: RecentCandidate[] = [
  {
    id: "hot-1",
    name: "David Kim",
    initials: "DK",
    position: "DevOps Engineer",
    status: "offer",
    risk: "high",
    time: "High priority",
    avatarColor: "bg-warning",
  },
  {
    id: "hot-2",
    name: "Elena Rodriguez",
    initials: "ER",
    position: "UX Designer",
    status: "onsite",
    risk: "medium",
    time: "Offer pending",
    avatarColor: "bg-primary",
  },
  {
    id: "hot-3",
    name: "Marcus Johnson",
    initials: "MJ",
    position: "Product Manager",
    status: "technical",
    risk: "high",
    time: "Interview today",
    avatarColor: "bg-[#a855f7]",
  },
];

export const NEW_CANDIDATES: RecentCandidate[] = [
  {
    id: "1",
    name: "Sarah Chen",
    initials: "SC",
    position: "Senior Developer",
    status: "screening",
    risk: "low",
    time: "2h ago",
    avatarColor: "bg-info",
  },
  {
    id: "2",
    name: "Priya Patel",
    initials: "PP",
    position: "Data Analyst",
    status: "new",
    risk: "low",
    time: "Yesterday",
    avatarColor: "bg-success",
  },
  {
    id: "3",
    name: "Olena Kovalenko",
    initials: "OK",
    position: "Backend Developer",
    status: "new",
    risk: "low",
    time: "Yesterday",
    avatarColor: "bg-info",
  },
  {
    id: "4",
    name: "James Wilson",
    initials: "JW",
    position: "QA Engineer",
    status: "new",
    risk: "low",
    time: "2 days ago",
    avatarColor: "bg-primary",
  },
];

export const RECENT_CANDIDATES: RecentCandidate[] = NEW_CANDIDATES;

export const SECURITY_CHECK_QUEUE: SecurityCheckQueueItem[] = [
  {
    id: "1",
    candidateName: "David Kim",
    position: "DevOps Engineer",
    waitingDays: 12,
    status: "escalated",
  },
  {
    id: "2",
    candidateName: "Anastasia Melnyk",
    position: "Financial Analyst",
    waitingDays: 7,
    status: "in_review",
  },
  {
    id: "3",
    candidateName: "Tom Hughes",
    position: "Security Engineer",
    waitingDays: 3,
    status: "pending",
  },
  {
    id: "4",
    candidateName: "Yulia Bondar",
    position: "HR Specialist",
    waitingDays: 5,
    status: "in_review",
  },
];

export const NEED_ATTENTION_ITEMS: AttentionItem[] = [
  {
    id: "1",
    title: "High-risk candidate stalled",
    description: "David Kim has been in Security Check for 12 days without update.",
  },
  {
    id: "2",
    title: "Offer response overdue",
    description: "Elena Rodriguez offer expires in 24 hours — follow up required.",
  },
  {
    id: "3",
    title: "Missing documents",
    description: "2 candidates awaiting passport upload before background check.",
  },
  {
    id: "4",
    title: "Interview no-show",
    description: "Reschedule required for Marcus Johnson technical round.",
  },
];

export const UPCOMING_INTERVIEWS: UpcomingInterview[] = [
  {
    id: "1",
    time: "11:00 AM",
    candidateName: "Sarah Chen",
    position: "Senior Frontend Developer",
    interviewType: "Phone Screen",
    status: "completed",
  },
  {
    id: "2",
    time: "2:00 PM",
    candidateName: "Marcus Johnson",
    position: "Product Manager",
    interviewType: "Technical",
    status: "scheduled",
  },
  {
    id: "3",
    time: "3:30 PM",
    candidateName: "Elena Rodriguez",
    position: "UX Designer",
    interviewType: "Culture Fit",
    status: "in_progress",
  },
  {
    id: "4",
    time: "4:45 PM",
    candidateName: "Olena Kovalenko",
    position: "Backend Developer",
    interviewType: "Technical",
    status: "scheduled",
  },
];

export const TEAM_PERFORMANCE_METRICS: TeamPerformanceMetric[] = [
  {
    id: "hires",
    label: "Hires this month",
    value: "8",
    change: "+2 vs last month",
    direction: "up",
  },
  {
    id: "time-to-hire",
    label: "Avg. time to hire",
    value: "24 days",
    change: "-3 days",
    direction: "up",
  },
  {
    id: "interviews",
    label: "Interviews completed",
    value: "42",
    change: "+12 this week",
    direction: "up",
  },
  {
    id: "conversion",
    label: "Offer acceptance",
    value: "78%",
    change: "-4%",
    direction: "down",
  },
];

export const RECRUITER_WORKLOAD: RecruiterWorkloadItem[] = [
  {
    id: "1",
    name: "Alex Morgan",
    initials: "AM",
    activeCandidates: 24,
    openTasks: 8,
    interviewsToday: 2,
    avatarColor: "bg-info",
  },
  {
    id: "2",
    name: "Jamie Lee",
    initials: "JL",
    activeCandidates: 19,
    openTasks: 6,
    interviewsToday: 1,
    avatarColor: "bg-primary",
  },
  {
    id: "3",
    name: "Sam Taylor",
    initials: "ST",
    activeCandidates: 15,
    openTasks: 4,
    interviewsToday: 2,
    avatarColor: "bg-[#a855f7]",
  },
  {
    id: "4",
    name: "Chris Rivera",
    initials: "CR",
    activeCandidates: 12,
    openTasks: 3,
    interviewsToday: 0,
    avatarColor: "bg-success",
  },
];

export const OPEN_VACANCIES: OpenVacancyItem[] = [
  {
    id: "1",
    position: "Senior Frontend Developer",
    department: "Engineering",
    daysOpen: 18,
    candidates: 32,
    priority: "high",
  },
  {
    id: "2",
    position: "Product Manager",
    department: "Product",
    daysOpen: 24,
    candidates: 18,
    priority: "urgent",
  },
  {
    id: "3",
    position: "UX Designer",
    department: "Design",
    daysOpen: 12,
    candidates: 21,
    priority: "medium",
  },
  {
    id: "4",
    position: "DevOps Engineer",
    department: "Engineering",
    daysOpen: 9,
    candidates: 14,
    priority: "high",
  },
];

export const ADMIN_SUMMARY_METRICS: AdminSummaryMetric[] = [
  {
    id: "users",
    label: "Users",
    value: 24,
    description: "3 admins · 5 team leads · 16 recruiters",
    href: ROUTES.USERS,
  },
  {
    id: "departments",
    label: "Departments",
    value: 6,
    description: "Engineering, Product, Design, HR, Sales, Operations",
    href: ROUTES.DEPARTMENT("engineering"),
  },
  {
    id: "vacancies",
    label: "Vacancies",
    value: 10,
    description: "3 urgent · 4 high priority",
    href: ROUTES.POSITIONS,
  },
  {
    id: "candidates",
    label: "Candidates",
    value: 248,
    description: "86 in active interview stages",
    href: ROUTES.CANDIDATES,
  },
  {
    id: "tasks",
    label: "Tasks",
    value: 47,
    description: "12 due today · 4 overdue",
    href: ROUTES.TASKS,
  },
  {
    id: "integrations",
    label: "Integrations",
    value: 4,
    description: "Google, Jira, Make.com, Drive",
    href: ROUTES.DATA_CENTER,
  },
];

export const INTEGRATION_STATUS: IntegrationStatusItem[] = [
  { id: "google", name: "Google Workspace", status: "connected", lastSync: "5 min ago" },
  { id: "jira", name: "Jira", status: "connected", lastSync: "12 min ago" },
  { id: "make", name: "Make.com", status: "warning", lastSync: "2h ago" },
  { id: "drive", name: "Google Drive", status: "connected", lastSync: "8 min ago" },
];

export const ACTIVITY_FEED: ActivityEntry[] = [
  {
    id: "1",
    type: "candidate_created",
    title: "Candidate Created",
    description: "Sarah Chen added to Senior Developer pipeline",
    time: "10 min ago",
    timestamp: 10,
    actor: "Alex Morgan",
  },
  {
    id: "2",
    type: "interview_scheduled",
    title: "Interview Scheduled",
    description: "Marcus Johnson — Product Manager, Technical Round",
    time: "1h ago",
    timestamp: 60,
    actor: "Jamie Lee",
  },
  {
    id: "3",
    type: "sb_started",
    title: "SB Started",
    description: "Elena Rodriguez security background check initiated",
    time: "2h ago",
    timestamp: 120,
    actor: "Sam Taylor",
  },
  {
    id: "4",
    type: "sb_approved",
    title: "SB Approved",
    description: "David Kim cleared for offer stage",
    time: "3h ago",
    timestamp: 180,
    actor: "Alex Morgan",
  },
  {
    id: "5",
    type: "offer_sent",
    title: "Offer Sent",
    description: "Priya Patel received offer for Data Analyst role",
    time: "5h ago",
    timestamp: 300,
    actor: "Chris Rivera",
  },
  {
    id: "6",
    type: "candidate_created",
    title: "New Candidate Assigned",
    description: "Olena Kovalenko assigned to Backend Developer vacancy",
    time: "6h ago",
    timestamp: 360,
    actor: "Jamie Lee",
  },
];

export const TEAM_ACTIVITY_FEED: ActivityEntry[] = ACTIVITY_FEED;
