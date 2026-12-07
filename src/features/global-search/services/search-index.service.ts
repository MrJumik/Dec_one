import type { Application } from "@/features/applications/types/application.types";
import type { Candidate } from "@/features/candidates/types/candidate.types";
import { getCandidateSearchTerms } from "@/features/candidates/utils/candidate-search";
import type { Position } from "@/features/positions/types/position.types";
import type { Department } from "@/features/positions/types/position.types";
import type { SearchResultItem } from "@/features/global-search/types/search.types";
import type { Task } from "@/features/tasks/types/task.types";
import type { ManagedUser } from "@/features/users/types/user.types";

interface SearchIndexInput {
  candidates: Candidate[];
  applications: Application[];
  positions: Position[];
  tasks: Task[];
  users: ManagedUser[];
  departments: Department[];
}

function buildApplicationResults(applications: Application[]): SearchResultItem[] {
  return applications.map((application) => ({
    id: `application-${application.id}`,
    entityId: application.id,
    category: "applications" as const,
    title: application.candidateName,
    subtitle: `${application.positionTitle} · ${application.status}`,
    keywords: [
      application.candidateName,
      application.candidatePhone,
      application.candidateEmail,
      application.positionTitle,
      application.status,
      application.source,
    ]
      .filter(Boolean)
      .map((value) => value.toLowerCase()),
  }));
}

function buildCandidateResults(candidates: Candidate[]): SearchResultItem[] {
  return candidates.map((candidate) => ({
    id: `candidate-${candidate.id}`,
    entityId: candidate.id,
    category: "candidates" as const,
    title: candidate.fullName,
    subtitle: `${candidate.position} · ${candidate.phone}`,
    keywords: [
      ...getCandidateSearchTerms(candidate),
      candidate.city,
      candidate.stage,
    ].map((value) => value.toLowerCase()),
  }));
}

function buildPositionResults(positions: Position[]): SearchResultItem[] {
  return positions.map((position) => ({
    id: `position-${position.id}`,
    entityId: position.id,
    category: "positions" as const,
    title: position.name,
    subtitle: `${position.department} · ${position.status}`,
    keywords: [position.name, position.department, position.status, position.hiringManager].map(
      (value) => value.toLowerCase()
    ),
  }));
}

function buildTaskResults(tasks: Task[]): SearchResultItem[] {
  return tasks.map((task) => {
    const relatedParts = [task.candidateName, task.vacancyName ?? task.position].filter(Boolean);
    const subtitle =
      relatedParts.length > 0
        ? `${relatedParts.join(" · ")} · ${task.assignedRecruiter}`
        : task.assignedRecruiter;

    return {
      id: `task-${task.id}`,
      entityId: task.id,
      category: "tasks" as const,
      title: task.title,
      subtitle,
      keywords: [
        task.title,
        task.description,
        task.candidateName,
        task.vacancyName,
        task.position,
        task.department,
        task.assignedRecruiter,
        task.status,
      ]
        .filter(Boolean)
        .map((value) => value!.toLowerCase()),
    };
  });
}

function buildUserResults(users: ManagedUser[]): SearchResultItem[] {
  return users.map((user) => ({
    id: `user-${user.id}`,
    entityId: user.id,
    category: "users" as const,
    title: user.fullName,
    subtitle: `${user.role.replace("_", " ")} · ${user.email}`,
    keywords: [user.fullName, user.email, user.phone, user.department, user.role].map((value) =>
      value.toLowerCase()
    ),
  }));
}

function buildDepartmentResults(departments: Department[]): SearchResultItem[] {
  return departments.map((department) => ({
    id: `department-${department.id}`,
    entityId: department.id,
    category: "departments" as const,
    title: department.name,
    subtitle: department.description,
    keywords: [department.name, department.description].map((value) => value.toLowerCase()),
  }));
}

function buildSearchIndex(input: SearchIndexInput): SearchResultItem[] {
  return [
    ...buildCandidateResults(input.candidates),
    ...buildApplicationResults(input.applications),
    ...buildPositionResults(input.positions),
    ...buildTaskResults(input.tasks),
    ...buildUserResults(input.users),
    ...buildDepartmentResults(input.departments),
  ];
}

export { buildSearchIndex };
