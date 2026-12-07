export type TaskStatus = "todo" | "in_progress" | "done" | "cancelled";

export type TaskPriority = "critical" | "high" | "medium" | "low";

export interface TaskTimelineEvent {
  id: string;
  title: string;
  description: string;
  date: string;
}

export interface Task {
  id: string;
  title: string;
  description: string;
  assignedRecruiter: string;
  deadline: string;
  priority: TaskPriority;
  status: TaskStatus;
  timeline: TaskTimelineEvent[];
  createdAt: string;
  updatedAt: string;
  candidateId?: string;
  candidateName?: string;
  position?: string;
  vacancyId?: string;
  vacancyName?: string;
  department?: string;
}

export interface CreateTaskInput {
  title: string;
  description: string;
  assignedRecruiter: string;
  deadline: string;
  priority: TaskPriority;
  candidateId?: string;
  candidateName?: string;
  position?: string;
  vacancyId?: string;
  vacancyName?: string;
  department?: string;
}

export interface UpdateTaskInput {
  title?: string;
  description?: string;
  candidateId?: string;
  candidateName?: string;
  position?: string;
  vacancyId?: string;
  vacancyName?: string;
  department?: string;
  assignedRecruiter?: string;
  deadline?: string;
  priority?: TaskPriority;
  status?: TaskStatus;
}
