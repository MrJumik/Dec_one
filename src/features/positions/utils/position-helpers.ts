import { normalizeCandidateBaseIds } from "@/features/candidates/constants/candidate-bases";
import type { Candidate } from "@/features/candidates/types/candidate.types";
import type {
  CreatePositionInput,
  Position,
} from "@/features/positions/types/position.types";
import { isDemoMode } from "@/lib/demo/config";
import { DEMO_POSITIONS } from "@/lib/demo/seeds/demo-vacancies.seed";
import { addDays, format } from "date-fns";

const POSITION_SEEDS: Omit<
  Position,
  "id" | "currentHired" | "notes" | "deadline"
>[] = [
  {
    name: "Senior Frontend Developer",
    baseIds: ["dec_1"],
    department: "Інженерія",
    priority: "high",
    status: "active",
    salaryFrom: 120000,
    salaryTo: 180000,
    currency: "UAH",
    hiringGoal: 3,
    recruiter: "Марія Шевченко",
    hiringManager: "Дмитро Коваленко",
    description: "Build and maintain the December One recruitment platform frontend using React and Next.js.",
    requirements: "5+ years React/TypeScript, experience with design systems and performance optimization.",
  },
  {
    name: "Product Manager",
    baseIds: ["dec_1"],
    department: "Продукт",
    priority: "critical",
    status: "active",
    salaryFrom: 140000,
    salaryTo: 200000,
    currency: "UAH",
    hiringGoal: 2,
    recruiter: "Олена Кравченко",
    hiringManager: "Анна Петренко",
    description: "Own roadmap for ATS modules including candidates, positions, and analytics.",
    requirements: "3+ years B2B SaaS product management, strong stakeholder communication.",
  },
  {
    name: "UX Designer",
    baseIds: ["dec_1"],
    department: "Дизайн",
    priority: "medium",
    status: "active",
    salaryFrom: 90000,
    salaryTo: 140000,
    currency: "UAH",
    hiringGoal: 2,
    recruiter: "Ірина Бондар",
    hiringManager: "Юлія Бондар",
    description: "Design premium recruiter workflows across dashboard, candidates, and positions.",
    requirements: "Portfolio demonstrating complex enterprise UX, Figma expertise.",
  },
  {
    name: "DevOps Engineer",
    baseIds: ["dec_1"],
    department: "Інженерія",
    priority: "high",
    status: "active",
    salaryFrom: 130000,
    salaryTo: 190000,
    currency: "UAH",
    hiringGoal: 1,
    recruiter: "Віктор Лисенко",
    hiringManager: "Дмитро Коваленко",
    description: "Manage cloud infrastructure, CI/CD, and observability for the CRM platform.",
    requirements: "AWS/Kubernetes, Terraform, monitoring stacks.",
  },
  {
    name: "Data Analyst",
    baseIds: ["dec_1"],
    department: "Операції",
    priority: "medium",
    status: "paused",
    salaryFrom: 80000,
    salaryTo: 120000,
    currency: "UAH",
    hiringGoal: 2,
    recruiter: "Андрій Мельник",
    hiringManager: "Максим Стефанишин",
    description: "Deliver hiring analytics, funnel reporting, and recruiter performance insights.",
    requirements: "SQL, Python, dashboard tools, recruitment metrics experience preferred.",
  },
  {
    name: "Backend Developer",
    baseIds: ["dec_1"],
    department: "Інженерія",
    priority: "high",
    status: "active",
    salaryFrom: 110000,
    salaryTo: 170000,
    currency: "UAH",
    hiringGoal: 2,
    recruiter: "Марія Шевченко",
    hiringManager: "Дмитро Коваленко",
    description: "Develop APIs and services powering candidate and position management.",
    requirements: "Node.js/PostgreSQL, REST design, auth patterns.",
  },
  {
    name: "Marketing Manager",
    baseIds: ["mass"],
    department: "Маркетинг",
    priority: "low",
    status: "draft",
    salaryFrom: 70000,
    salaryTo: 110000,
    currency: "UAH",
    hiringGoal: 1,
    recruiter: "Олена Кравченко",
    hiringManager: "Анна Петренко",
    description: "Lead employer branding and recruitment marketing campaigns.",
    requirements: "B2B marketing experience, content and campaign management.",
  },
  {
    name: "Sales Lead",
    baseIds: ["mass"],
    department: "Продажі",
    priority: "medium",
    status: "active",
    salaryFrom: 100000,
    salaryTo: 160000,
    currency: "UAH",
    hiringGoal: 1,
    recruiter: "Ірина Бондар",
    hiringManager: "Сергій Романенко",
    description: "Drive enterprise sales for December One ATS subscriptions.",
    requirements: "5+ years SaaS sales, team leadership experience.",
  },
  {
    name: "Security Engineer",
    baseIds: ["dec_1"],
    department: "Інженерія",
    priority: "critical",
    status: "active",
    salaryFrom: 150000,
    salaryTo: 220000,
    currency: "UAH",
    hiringGoal: 1,
    recruiter: "Віктор Лисенко",
    hiringManager: "Дмитро Коваленко",
    description: "Own security reviews, compliance, and background check integrations.",
    requirements: "Application security, SOC2 familiarity, security tooling.",
  },
  {
    name: "Recruiter",
    baseIds: ["mass"],
    department: "Кадровий відділ",
    priority: "medium",
    status: "closed",
    salaryFrom: 60000,
    salaryTo: 90000,
    currency: "UAH",
    hiringGoal: 2,
    recruiter: "Андрій Мельник",
    hiringManager: "Юлія Бондар",
    description: "Full-cycle recruiting for internal December One hiring needs.",
    requirements: "2+ years technical recruiting, ATS experience.",
  },
];

const DEADLINE_OFFSETS = [45, 30, 60, 21, 90, 35, 14, 50, 75, 7];

export function generateMockPositions(): Position[] {
  const today = new Date();
  return POSITION_SEEDS.map((seed, index) => ({
    ...seed,
    id: String(index + 1),
    currentHired: 0,
    deadline: format(addDays(today, DEADLINE_OFFSETS[index] ?? 30), "yyyy-MM-dd"),
    notes: seed.name === "Recruiter" ? "Position filled for Q1 — reopening planned for Q3." : undefined,
  }));
}

export function createPositionFromInput(input: CreatePositionInput): Position {
  const now = new Date().toISOString();

  return {
    id: `pos-${Date.now()}`,
    ...input,
    currentHired: 0,
    createdAt: now,
    updatedAt: now,
    openedAt: input.openedAt ?? (input.status === "active" ? now : undefined),
  };
}

export function getPositionRemaining(position: Position): number {
  return Math.max(0, position.hiringGoal - position.currentHired);
}

export function formatSalaryRange(position: Position): string {
  const formatter = new Intl.NumberFormat("uk-UA");
  return `${formatter.format(position.salaryFrom)} – ${formatter.format(position.salaryTo)} ${position.currency}`;
}

export function formatPositionDeadline(deadline: string): string {
  return format(new Date(`${deadline}T00:00:00`), "MMM d, yyyy");
}

export function getPositionProgress(position: Position): number {
  if (!position.hiringGoal) return 0;
  return Math.min(100, Math.round((position.currentHired / position.hiringGoal) * 100));
}

export function getHiredCountForPosition(
  position: Pick<Position, "name">,
  candidates: readonly Candidate[]
): number {
  return candidates.filter(
    (candidate) => candidate.stage === "hired" && candidate.position === position.name
  ).length;
}

export function withDerivedHiredCount(
  position: Position,
  candidates: readonly Candidate[]
): Position {
  return { ...position, currentHired: getHiredCountForPosition(position, candidates) };
}

export const INITIAL_MOCK_POSITIONS = isDemoMode() ? DEMO_POSITIONS : generateMockPositions();

/** Backfills legacy vacancies that were persisted before base binding existed. */
export function withVacancyBaseDefaults(position: Position): Position {
  const normalizedBaseIds = normalizeCandidateBaseIds(position.baseIds);
  if (normalizedBaseIds?.length) return { ...position, baseIds: normalizedBaseIds };
  const seed = INITIAL_MOCK_POSITIONS.find(
    (candidate) => candidate.id === position.id || candidate.name === position.name
  );
  return seed?.baseIds?.length ? { ...position, baseIds: seed.baseIds } : position;
}
