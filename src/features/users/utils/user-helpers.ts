import type {
  CreateManagedUserInput,
  ManagedUser,
} from "@/features/users/types/user.types";
import { ROLE_PERMISSIONS } from "@/features/auth/constants/roles-permissions";
import { TEAM_LEAD_DEPARTMENTS } from "@/features/users/constants/mock-users";

const AVATAR_COLORS = [
  "bg-primary/15 text-primary",
  "bg-sky-500/15 text-sky-400",
  "bg-emerald-500/15 text-emerald-400",
  "bg-violet-500/15 text-violet-400",
  "bg-amber-500/15 text-amber-400",
  "bg-rose-500/15 text-rose-400",
] as const;

function getInitials(firstName: string, lastName: string): string {
  const first = firstName.trim()[0]?.toUpperCase() ?? "";
  const last = lastName.trim()[0]?.toUpperCase() ?? "";
  return `${first}${last}` || "U";
}

function resolveDepartment(input: CreateManagedUserInput): string {
  if (input.role === "recruiter" && input.teamLead) {
    return TEAM_LEAD_DEPARTMENTS[input.teamLead as keyof typeof TEAM_LEAD_DEPARTMENTS] ?? input.department;
  }

  return input.department;
}

function createManagedUserFromInput(input: CreateManagedUserInput): ManagedUser {
  const id = `user-${crypto.randomUUID().slice(0, 8)}`;
  const colorIndex = Math.floor(Math.random() * AVATAR_COLORS.length);

  return {
    id,
    fullName: input.fullName.trim(),
    email: input.email.trim().toLowerCase(),
    phone: input.phone.trim(),
    initials: getInitials(input.firstName, input.lastName),
    avatarColor: AVATAR_COLORS[colorIndex],
    role: input.role,
    department: resolveDepartment(input),
    teamLead: input.role === "recruiter" ? input.teamLead : null,
    status: "pending",
    lastLoginAt: null,
    permissions: [...ROLE_PERMISSIONS[input.role]],
  };
}

function splitFullName(fullName: string): { firstName: string; lastName: string } {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);

  if (parts.length === 0) {
    return { firstName: "", lastName: "" };
  }

  if (parts.length === 1) {
    return { firstName: parts[0], lastName: "" };
  }

  return {
    firstName: parts[0],
    lastName: parts.slice(1).join(" "),
  };
}

export { createManagedUserFromInput, getInitials, resolveDepartment, splitFullName };
