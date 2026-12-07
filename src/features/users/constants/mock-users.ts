import type { ManagedUser } from "@/features/users/types/user.types";
import { isDemoMode } from "@/lib/demo/config";
import { DEMO_MANAGED_USERS } from "@/lib/demo/seeds/demo-users.seed";

export type MockManagedUserSeed = Omit<ManagedUser, "permissions">;

const LEGACY_DEPARTMENT_OPTIONS = [
  "Engineering",
  "Product",
  "Sales",
  "Operations",
  "Human Resources",
] as const;

const DEMO_DEPARTMENT_OPTIONS = [
  "Виробництво",
  "Інженерія",
  "Сервіс",
  "Логістика",
  "Кадровий відділ",
] as const;

export const DEPARTMENT_OPTIONS = isDemoMode()
  ? DEMO_DEPARTMENT_OPTIONS
  : LEGACY_DEPARTMENT_OPTIONS;

const LEGACY_TEAM_LEAD_OPTIONS = [
  "Alex Morgan",
  "Priya Patel",
  "Michael O'Brien",
] as const;

export const TEAM_LEAD_OPTIONS = isDemoMode()
  ? (["Андрій Мельник", "Марія Шевченко"] as const)
  : LEGACY_TEAM_LEAD_OPTIONS;

export const TEAM_LEAD_DEPARTMENTS: Record<string, string> = isDemoMode()
  ? {
      "Андрій Мельник": "Виробництво",
      "Марія Шевченко": "Кадровий відділ",
    }
  : {
      "Alex Morgan": "Engineering",
      "Priya Patel": "Product",
      "Michael O'Brien": "Sales",
    };

const LEGACY_MOCK_MANAGED_USERS: MockManagedUserSeed[] = [
  {
    id: "user-sarah-chen",
    fullName: "Sarah Chen",
    email: "admin@december-one.io",
    phone: "+1 (415) 555-0101",
    initials: "SC",
    avatarColor: "bg-violet-500/15 text-violet-400",
    role: "admin",
    department: "Operations",
    teamLead: null,
    status: "active",
    lastLoginAt: "2026-07-25T08:42:00.000Z",
  },
  {
    id: "user-alex-morgan",
    fullName: "Alex Morgan",
    email: "alex.morgan@december-one.io",
    phone: "+1 (628) 555-0102",
    initials: "AM",
    avatarColor: "bg-primary/15 text-primary",
    role: "team_lead",
    department: "Engineering",
    teamLead: null,
    status: "active",
    lastLoginAt: "2026-07-25T07:15:00.000Z",
  },
  {
    id: "user-priya-patel",
    fullName: "Priya Patel",
    email: "priya.patel@december-one.io",
    phone: "+1 (628) 555-0103",
    initials: "PP",
    avatarColor: "bg-emerald-500/15 text-emerald-400",
    role: "team_lead",
    department: "Product",
    teamLead: null,
    status: "active",
    lastLoginAt: "2026-07-24T16:30:00.000Z",
  },
  {
    id: "user-michael-obrien",
    fullName: "Michael O'Brien",
    email: "michael.obrien@december-one.io",
    phone: "+1 (415) 555-0104",
    initials: "MO",
    avatarColor: "bg-amber-500/15 text-amber-400",
    role: "team_lead",
    department: "Sales",
    teamLead: null,
    status: "active",
    lastLoginAt: "2026-07-23T11:05:00.000Z",
  },
  {
    id: "user-jordan-lee",
    fullName: "Jordan Lee",
    email: "recruiter@december-one.io",
    phone: "+1 (628) 555-0105",
    initials: "JL",
    avatarColor: "bg-sky-500/15 text-sky-400",
    role: "recruiter",
    department: "Engineering",
    teamLead: "Alex Morgan",
    status: "active",
    lastLoginAt: "2026-07-25T06:58:00.000Z",
  },
  {
    id: "user-marcus-rivera",
    fullName: "Marcus Rivera",
    email: "marcus.rivera@december-one.io",
    phone: "+1 (628) 555-0106",
    initials: "MR",
    avatarColor: "bg-cyan-500/15 text-cyan-400",
    role: "recruiter",
    department: "Engineering",
    teamLead: "Alex Morgan",
    status: "active",
    lastLoginAt: "2026-07-24T14:22:00.000Z",
  },
  {
    id: "user-james-wilson",
    fullName: "James Wilson",
    email: "james.wilson@december-one.io",
    phone: "+1 (415) 555-0107",
    initials: "JW",
    avatarColor: "bg-blue-500/15 text-blue-400",
    role: "recruiter",
    department: "Engineering",
    teamLead: "Alex Morgan",
    status: "active",
    lastLoginAt: "2026-07-22T09:41:00.000Z",
  },
  {
    id: "user-elena-vasquez",
    fullName: "Elena Vasquez",
    email: "elena.vasquez@december-one.io",
    phone: "+1 (628) 555-0108",
    initials: "EV",
    avatarColor: "bg-rose-500/15 text-rose-400",
    role: "recruiter",
    department: "Product",
    teamLead: "Priya Patel",
    status: "active",
    lastLoginAt: "2026-07-25T05:12:00.000Z",
  },
  {
    id: "user-david-kim",
    fullName: "David Kim",
    email: "david.kim@december-one.io",
    phone: "+1 (628) 555-0109",
    initials: "DK",
    avatarColor: "bg-slate-500/15 text-slate-400",
    role: "recruiter",
    department: "Product",
    teamLead: "Priya Patel",
    status: "inactive",
    lastLoginAt: "2026-06-18T13:47:00.000Z",
  },
  {
    id: "user-anna-kowalski",
    fullName: "Anna Kowalski",
    email: "anna.kowalski@december-one.io",
    phone: "+1 (415) 555-0110",
    initials: "AK",
    avatarColor: "bg-fuchsia-500/15 text-fuchsia-400",
    role: "recruiter",
    department: "Sales",
    teamLead: "Michael O'Brien",
    status: "pending",
    lastLoginAt: null,
  },
  {
    id: "user-tom-hughes",
    fullName: "Tom Hughes",
    email: "tom.hughes@december-one.io",
    phone: "+1 (628) 555-0111",
    initials: "TH",
    avatarColor: "bg-indigo-500/15 text-indigo-400",
    role: "recruiter",
    department: "Operations",
    teamLead: null,
    status: "active",
    lastLoginAt: "2026-07-21T10:33:00.000Z",
  },
  {
    id: "user-rachel-foster",
    fullName: "Rachel Foster",
    email: "rachel.foster@december-one.io",
    phone: "+1 (415) 555-0112",
    initials: "RF",
    avatarColor: "bg-orange-500/15 text-orange-400",
    role: "recruiter",
    department: "Human Resources",
    teamLead: null,
    status: "active",
    lastLoginAt: "2026-07-24T08:19:00.000Z",
  },
];

export const MOCK_MANAGED_USERS: MockManagedUserSeed[] = isDemoMode()
  ? DEMO_MANAGED_USERS
  : LEGACY_MOCK_MANAGED_USERS;
