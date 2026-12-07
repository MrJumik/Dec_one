import type { Task } from "@/features/tasks/types/task.types";
import { buildScopeSubject } from "@/lib/access-control/subjects";
import type { ScopeContext, ScopeSubject } from "@/lib/access-control/types";

export function taskToScopeSubject(task: Task, context: ScopeContext): ScopeSubject {
  return buildScopeSubject(context, {
    id: task.id,
    ownerName: task.assignedRecruiter,
    department: task.department,
    relatedNames: [
      task.assignedRecruiter,
      task.candidateName,
      task.position,
      task.vacancyName,
      task.department,
    ],
  });
}
