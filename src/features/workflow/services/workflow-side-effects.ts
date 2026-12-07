import { useActivityFeedStore } from "@/features/activity-feed/stores/activity-feed.store";
import type { ActivityFeedEventType } from "@/features/activity-feed/types/activity-feed.types";
import { useNotificationsStore } from "@/features/notifications/stores/notifications.store";
import type { NotificationType } from "@/features/notifications/types/notification.types";
import type { WorkflowActor } from "@/features/workflow/types/workflow.types";
import { ROUTES } from "@/lib/constants/routes";

interface EmitActivityFeedInput {
  type: ActivityFeedEventType;
  actor: WorkflowActor;
  action: string;
  target: string;
  targetHref?: string;
}

interface EmitNotificationInput {
  type: NotificationType;
  category: "tasks" | "candidates" | "system";
  title: string;
  description: string;
  actionHref?: string;
  actionLabel?: string;
}

export function emitActivityFeedEvent(input: EmitActivityFeedInput): void {
  useActivityFeedStore.getState().addEvent({
    type: input.type,
    userId: input.actor.userId,
    userName: input.actor.userName,
    userInitials: input.actor.userInitials,
    userAvatarColor: input.actor.userAvatarColor,
    action: input.action,
    target: input.target,
    targetHref: input.targetHref,
  });
}

export function emitNotification(input: EmitNotificationInput): void {
  useNotificationsStore.getState().addNotification({
    type: input.type,
    category: input.category,
    title: input.title,
    description: input.description,
    actionHref: input.actionHref,
    actionLabel: input.actionLabel,
  });
}

export function candidateHref(candidateId: string): string {
  return ROUTES.CANDIDATE(candidateId);
}

export function positionHref(positionId: string): string {
  return ROUTES.POSITION(positionId);
}

export function taskHref(taskId: string): string {
  return `${ROUTES.TASKS}?task=${taskId}`;
}
