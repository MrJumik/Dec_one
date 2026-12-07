import { createMockSession, getMockUserByRole } from "@/features/auth/constants/mock-users";
import type { Session, User } from "@/features/auth/types/auth.types";

/** Default mock user — Team Lead (Alex Morgan). */
export const MOCK_SESSION_USER: User =
  getMockUserByRole("team_lead") ?? {
    id: "user-alex-morgan",
    email: "alex.morgan@december-one.io",
    fullName: "Alex Morgan",
    initials: "AM",
    role: "team_lead",
    avatarColor: "bg-primary/15 text-primary",
  };

export const MOCK_SESSION: Session = createMockSession(MOCK_SESSION_USER);
