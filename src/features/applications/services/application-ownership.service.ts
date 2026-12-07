import type { Application, ApplicationOwner } from "@/features/applications/types/application.types";
import type { User } from "@/features/auth/types/auth.types";

export function isApplicationUnassigned(application: Application): boolean {
  return application.owner === null;
}

export function isOwnedByCurrentUser(application: Application, user: User | null): boolean {
  if (!user || !application.owner) {
    return false;
  }

  return application.owner.id === user.id;
}

export function canTakeIntoWork(
  application: Application,
  user: User | null
): boolean {
  if (!user || application.owner) {
    return false;
  }

  return true;
}

export function shouldShowProcessingInfo(
  application: Application,
  user: User | null
): boolean {
  return Boolean(application.owner && !isOwnedByCurrentUser(application, user));
}

export function mapUserToApplicationOwner(user: User): ApplicationOwner {
  return {
    id: user.id,
    name: user.fullName,
    initials: user.initials,
    avatarColor: user.avatarColor,
    role: user.role,
  };
}
