import { addDays, format, subDays } from "date-fns";

import { DEMO_CANDIDATES } from "@/lib/demo/seeds/demo-candidates.seed";
import type {
  CreateTaskInput,
  Task,
  TaskStatus,
  TaskTimelineEvent,
} from "@/features/tasks/types/task.types";

const TASK_TEMPLATES = [
  {
    title: "Schedule technical interview",
    description: "Coordinate with engineering team and send calendar invite to the candidate.",
    linked: true,
  },
  {
    title: "Weekly pipeline review",
    description: "Review open roles, stalled candidates, and team capacity for the week ahead.",
    linked: false,
  },
  {
    title: "Collect security clearance documents",
    description: "Request passport copy, tax ID, and military registration for background check.",
    linked: true,
  },
  {
    title: "Update hiring dashboard notes",
    description: "Summarize key metrics and blockers for the next leadership sync.",
    linked: false,
  },
  {
    title: "Prepare offer letter",
    description: "Draft compensation package and send for hiring manager approval.",
    linked: true,
  },
  {
    title: "Follow up after interview",
    description: "Call candidate within 24 hours to gather feedback and next-step expectations.",
    linked: true,
  },
  {
    title: "Refresh job board postings",
    description: "Review active vacancy listings and update descriptions where needed.",
    linked: false,
  },
  {
    title: "Verify reference contacts",
    description: "Reach out to two professional references provided by the candidate.",
    linked: true,
  },
  {
    title: "Plan recruiter stand-up agenda",
    description: "Prepare talking points for daily team sync and priority assignments.",
    linked: false,
  },
  {
    title: "Update candidate profile notes",
    description: "Document interview outcomes and recruiter assessment in the CRM profile.",
    linked: true,
  },
  {
    title: "Send rejection notification",
    description: "Prepare respectful rejection email with optional talent pool invitation.",
    linked: true,
  },
  {
    title: "Coordinate onboarding paperwork",
    description: "Ensure all pre-employment forms are signed before start date.",
    linked: true,
  },
] as const;

const RECRUITERS = ["Alex Morgan", "Jordan Lee", "Jamie Lee", "Sam Taylor"] as const;
const PRIORITIES = ["critical", "high", "medium", "low"] as const;
const STATUSES: TaskStatus[] = ["todo", "in_progress", "done", "cancelled"];

function buildTimeline(
  title: string,
  recruiter: string,
  status: TaskStatus,
  createdAt: string
): TaskTimelineEvent[] {
  const events: TaskTimelineEvent[] = [
    {
      id: `tl-${createdAt}-1`,
      title: "Task Created",
      description: `"${title}" was created and assigned to ${recruiter}`,
      date: createdAt,
    },
  ];

  if (status !== "todo") {
    events.push({
      id: `tl-${createdAt}-2`,
      title: "Status Updated",
      description: `Moved to ${status.replace("_", " ")}`,
      date: format(subDays(new Date(createdAt), -1), "yyyy-MM-dd'T'HH:mm:ss"),
    });
  }

  if (status === "done" || status === "cancelled") {
    events.push({
      id: `tl-${createdAt}-3`,
      title: status === "done" ? "Task Completed" : "Task Cancelled",
      description:
        status === "done"
          ? "Recruitment workflow step marked as complete"
          : "Task removed from active workflow",
      date: format(subDays(new Date(createdAt), -3), "yyyy-MM-dd'T'HH:mm:ss"),
    });
  }

  return events.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
}

export function generateMockTasks(): Task[] {
  const today = new Date();

  return TASK_TEMPLATES.map((template, index) => {
    const candidate =
      template.linked && DEMO_CANDIDATES.length > 0
        ? DEMO_CANDIDATES[index % DEMO_CANDIDATES.length]
        : undefined;
    const recruiter = RECRUITERS[index % RECRUITERS.length];
    const priority = PRIORITIES[index % PRIORITIES.length];
    const status = STATUSES[index % STATUSES.length];
    const createdAt = format(subDays(today, index * 2 + 1), "yyyy-MM-dd'T'HH:mm:ss");
    const deadline = format(addDays(today, index * 3 + 2), "yyyy-MM-dd");

    return {
      id: String(index + 1),
      title: template.title,
      description: template.description,
      candidateId: candidate?.id,
      candidateName: candidate?.fullName,
      position: candidate?.position,
      assignedRecruiter: recruiter,
      deadline,
      priority,
      status,
      timeline: buildTimeline(template.title, recruiter, status, createdAt),
      createdAt,
      updatedAt: createdAt,
    };
  });
}

export function createTaskFromInput(input: CreateTaskInput): Task {
  const now = new Date().toISOString();
  return {
    id: `task-${Date.now()}`,
    title: input.title.trim(),
    description: input.description.trim(),
    candidateId: input.candidateId,
    candidateName: input.candidateName,
    position: input.position,
    vacancyId: input.vacancyId,
    vacancyName: input.vacancyName,
    department: input.department,
    assignedRecruiter: input.assignedRecruiter,
    deadline: input.deadline,
    priority: input.priority,
    status: "todo",
    timeline: buildTimeline(input.title.trim(), input.assignedRecruiter, "todo", now),
    createdAt: now,
    updatedAt: now,
  };
}

export function formatTaskDeadline(deadline: string): string {
  return format(new Date(`${deadline}T00:00:00`), "MMM d, yyyy");
}

export function getStatusLabel(status: TaskStatus): string {
  const labels: Record<TaskStatus, string> = {
    todo: "To Do",
    in_progress: "In Progress",
    done: "Done",
    cancelled: "Cancelled",
  };
  return labels[status];
}

export function getPriorityLabel(priority: Task["priority"]): string {
  return priority.charAt(0).toUpperCase() + priority.slice(1);
}

export const INITIAL_MOCK_TASKS = generateMockTasks();
