import type { UserActionEvent, UserActivityData, UserLoginEvent } from "@/features/users/types/user.types";

const BASE_LOGIN_HISTORY: Omit<UserLoginEvent, "id">[] = [
  {
    timestamp: "2026-07-25T08:42:00.000Z",
    ipAddress: "192.168.1.42",
    device: "Chrome · macOS",
    location: "Kyiv, Ukraine",
    success: true,
  },
  {
    timestamp: "2026-07-24T17:05:00.000Z",
    ipAddress: "192.168.1.42",
    device: "Chrome · macOS",
    location: "Kyiv, Ukraine",
    success: true,
  },
  {
    timestamp: "2026-07-23T09:18:00.000Z",
    ipAddress: "10.0.0.18",
    device: "Safari · iPhone",
    location: "Kyiv, Ukraine",
    success: true,
  },
  {
    timestamp: "2026-07-22T22:41:00.000Z",
    ipAddress: "203.0.113.14",
    device: "Firefox · Windows",
    location: "Warsaw, Poland",
    success: false,
  },
];

const BASE_RECENT_ACTIONS: Omit<UserActionEvent, "id">[] = [
  {
    timestamp: "2026-07-25T08:45:00.000Z",
    title: "Updated candidate profile",
    description: "Edited recruitment notes for Sarah Chen",
  },
  {
    timestamp: "2026-07-24T15:20:00.000Z",
    title: "Assigned recruitment task",
    description: "Created security check task for Marcus Johnson",
  },
  {
    timestamp: "2026-07-24T11:02:00.000Z",
    title: "Moved pipeline stage",
    description: "Advanced Elena Vasquez to Technical Interview",
  },
  {
    timestamp: "2026-07-23T16:48:00.000Z",
    title: "Viewed statistics report",
    description: "Opened team performance dashboard",
  },
  {
    timestamp: "2026-07-22T10:15:00.000Z",
    title: "Signed in",
    description: "Successful login from Chrome on macOS",
  },
];

function getUserActivity(userId: string): UserActivityData {
  return {
    loginHistory: BASE_LOGIN_HISTORY.map((entry, index) => ({
      ...entry,
      id: `${userId}-login-${index}`,
    })),
    recentActions: BASE_RECENT_ACTIONS.map((entry, index) => ({
      ...entry,
      id: `${userId}-action-${index}`,
    })),
  };
}

export { getUserActivity };
