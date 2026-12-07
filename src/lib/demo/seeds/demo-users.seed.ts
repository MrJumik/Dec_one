import type { MockUserAccount } from "@/features/auth/constants/mock-users";
import type { ManagedUser } from "@/features/users/types/user.types";
import { isDemoMode } from "@/lib/demo/config";

export type DemoManagedUserSeed = Omit<ManagedUser, "permissions">;

/**
 * Demo accounts exist only when demo mode is explicitly enabled and a password
 * is supplied through configuration. There is no built-in default password.
 */
export const DEMO_PASSWORD = isDemoMode()
  ? (process.env.NEXT_PUBLIC_DEMO_PASSWORD?.trim() ?? "")
  : "";

export const DEMO_TEAM_LEADS = [
  { id: "user-andrii-melnyk", fullName: "Андрій Мельник", email: "andrii.melnyk@december-one.ua" },
  { id: "user-maria-shevchenko", fullName: "Марія Шевченко", email: "maria.shevchenko@december-one.ua" },
] as const;

export const DEMO_RECRUITERS = [
  { id: "user-iryna-bondar", fullName: "Ірина Бондар", email: "iryna.bondar@december-one.ua", teamLead: "Андрій Мельник" },
  { id: "user-viktor-lysenko", fullName: "Віктор Лисенко", email: "viktor.lysenko@december-one.ua", teamLead: "Андрій Мельник" },
  { id: "user-natalia-koval", fullName: "Наталія Коваль", email: "natalia.koval@december-one.ua", teamLead: "Андрій Мельник" },
  { id: "user-pavlo-tkachenko", fullName: "Павло Ткаченко", email: "pavlo.tkachenko@december-one.ua", teamLead: "Марія Шевченко" },
  { id: "user-yuliia-marchenko", fullName: "Юлія Марченко", email: "yuliia.marchenko@december-one.ua", teamLead: "Марія Шевченко" },
  { id: "user-dmytro-savchenko", fullName: "Дмитро Савченко", email: "dmytro.savchenko@december-one.ua", teamLead: "Марія Шевченко" },
] as const;

export const DEMO_ADMIN = {
  id: "user-olena-kravchenko",
  fullName: "Олена Кравченко",
  email: "admin@december-one.ua",
} as const;

export const DEMO_SUPER_ADMIN = {
  id: "user-oleh-synytsia",
  fullName: "Олег Синиця",
  email: "tech.admin@december-one.ua",
} as const;

export const DEMO_HIRING_MANAGER = {
  id: "user-kateryna-honchar",
  fullName: "Катерина Гончар",
  email: "hiring.manager@december-one.ua",
} as const;

const AVATAR_BY_INDEX = [
  "bg-violet-500/15 text-violet-400",
  "bg-primary/15 text-primary",
  "bg-emerald-500/15 text-emerald-400",
  "bg-sky-500/15 text-sky-400",
  "bg-cyan-500/15 text-cyan-400",
  "bg-blue-500/15 text-blue-400",
  "bg-rose-500/15 text-rose-400",
  "bg-fuchsia-500/15 text-fuchsia-400",
  "bg-indigo-500/15 text-indigo-400",
] as const;

function initials(fullName: string): string {
  return fullName
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

export const DEMO_RECRUITER_NAMES = DEMO_RECRUITERS.map((r) => r.fullName);

export const DEMO_MANAGED_USERS: DemoManagedUserSeed[] = [
  {
    id: DEMO_ADMIN.id,
    fullName: DEMO_ADMIN.fullName,
    email: DEMO_ADMIN.email,
    phone: "+380 67 100 0101",
    initials: initials(DEMO_ADMIN.fullName),
    avatarColor: AVATAR_BY_INDEX[0],
    role: "admin",
    department: "Кадровий відділ",
    teamLead: null,
    status: "active",
    lastLoginAt: "2026-07-27T08:30:00.000Z",
  },
  {
    id: DEMO_SUPER_ADMIN.id,
    fullName: DEMO_SUPER_ADMIN.fullName,
    email: DEMO_SUPER_ADMIN.email,
    phone: "+380 67 100 0202",
    initials: initials(DEMO_SUPER_ADMIN.fullName),
    avatarColor: "bg-slate-500/15 text-slate-300",
    role: "super_admin",
    department: "IT",
    teamLead: null,
    status: "active",
    lastLoginAt: "2026-07-27T08:10:00.000Z",
  },
  {
    id: DEMO_HIRING_MANAGER.id,
    fullName: DEMO_HIRING_MANAGER.fullName,
    email: DEMO_HIRING_MANAGER.email,
    phone: "+380 67 100 0303",
    initials: initials(DEMO_HIRING_MANAGER.fullName),
    avatarColor: "bg-amber-500/15 text-amber-400",
    role: "hiring_manager",
    department: "Виробництво",
    teamLead: null,
    status: "active",
    lastLoginAt: "2026-07-27T07:20:00.000Z",
  },
  ...DEMO_TEAM_LEADS.map((lead, index) => ({
    id: lead.id,
    fullName: lead.fullName,
    email: lead.email,
    phone: `+380 67 100 010${index + 2}`,
    initials: initials(lead.fullName),
    avatarColor: AVATAR_BY_INDEX[index + 1],
    role: "team_lead" as const,
    department: index === 0 ? "Виробництво" : "Кадровий відділ",
    teamLead: null,
    status: "active" as const,
    lastLoginAt: "2026-07-27T07:45:00.000Z",
  })),
  ...DEMO_RECRUITERS.map((recruiter, index) => ({
    id: recruiter.id,
    fullName: recruiter.fullName,
    email: recruiter.email,
    phone: `+380 63 200 ${String(1000 + index).slice(-4)}`,
    initials: initials(recruiter.fullName),
    avatarColor: AVATAR_BY_INDEX[index + 3],
    role: "recruiter" as const,
    department: recruiter.teamLead === "Андрій Мельник" ? "Виробництво" : "Кадровий відділ",
    teamLead: recruiter.teamLead,
    status: "active" as const,
    lastLoginAt: "2026-07-26T16:20:00.000Z",
  })),
];

const DEMO_ACCOUNT_SEEDS: MockUserAccount[] = [
  {
    email: DEMO_ADMIN.email,
    password: DEMO_PASSWORD,
    user: {
      id: DEMO_ADMIN.id,
      email: DEMO_ADMIN.email,
      fullName: DEMO_ADMIN.fullName,
      initials: initials(DEMO_ADMIN.fullName),
      role: "admin",
      avatarColor: AVATAR_BY_INDEX[0],
    },
  },
  {
    email: DEMO_SUPER_ADMIN.email,
    password: DEMO_PASSWORD,
    user: {
      id: DEMO_SUPER_ADMIN.id,
      email: DEMO_SUPER_ADMIN.email,
      fullName: DEMO_SUPER_ADMIN.fullName,
      initials: initials(DEMO_SUPER_ADMIN.fullName),
      role: "super_admin",
      avatarColor: "bg-slate-500/15 text-slate-300",
    },
  },
  {
    email: DEMO_HIRING_MANAGER.email,
    password: DEMO_PASSWORD,
    user: {
      id: DEMO_HIRING_MANAGER.id,
      email: DEMO_HIRING_MANAGER.email,
      fullName: DEMO_HIRING_MANAGER.fullName,
      initials: initials(DEMO_HIRING_MANAGER.fullName),
      role: "hiring_manager",
      avatarColor: "bg-amber-500/15 text-amber-400",
    },
  },
  ...DEMO_TEAM_LEADS.map((lead, index) => ({
    email: lead.email,
    password: DEMO_PASSWORD,
    user: {
      id: lead.id,
      email: lead.email,
      fullName: lead.fullName,
      initials: initials(lead.fullName),
      role: "team_lead" as const,
      avatarColor: AVATAR_BY_INDEX[index + 1],
    },
  })),
  ...DEMO_RECRUITERS.map((recruiter, index) => ({
    email: recruiter.email,
    password: DEMO_PASSWORD,
    user: {
      id: recruiter.id,
      email: recruiter.email,
      fullName: recruiter.fullName,
      initials: initials(recruiter.fullName),
      role: "recruiter" as const,
      avatarColor: AVATAR_BY_INDEX[index + 3],
    },
  })),
];

export const DEMO_AUTH_ACCOUNTS: MockUserAccount[] = DEMO_PASSWORD
  ? DEMO_ACCOUNT_SEEDS
  : [];

export function findDemoUserById(userId: string) {
  return DEMO_AUTH_ACCOUNTS.find((account) => account.user.id === userId)?.user;
}

export function findDemoOwnerById(ownerId: string) {
  const user = findDemoUserById(ownerId);
  if (!user) return undefined;
  return {
    id: user.id,
    name: user.fullName,
    email: user.email,
    role: user.role,
    initials: user.initials,
    avatarColor: user.avatarColor,
  };
}

export function findDemoOwnerByRecruiterName(recruiterName: string, assignedAt?: string) {
  const index = DEMO_RECRUITERS.findIndex((entry) => entry.fullName === recruiterName);
  if (index === -1) return undefined;
  const recruiter = DEMO_RECRUITERS[index];

  return {
    id: recruiter.id,
    name: recruiter.fullName,
    email: recruiter.email,
    role: "recruiter" as const,
    initials: initials(recruiter.fullName),
    avatarColor: AVATAR_BY_INDEX[index + 3],
    assignedAt,
  };
}
