import { format, subDays } from "date-fns";

import { DEFAULT_AUTOMATION_STATE } from "@/features/candidates/constants/automation.constants";
import { CANDIDATE_SOURCE_OPTIONS } from "@/features/candidates/constants/candidate-source.constants";
import { DEFAULT_CANDIDATE_BASE_ID } from "@/features/candidates/constants/candidate-bases";
import type { CandidateInteraction } from "@/features/candidates/types/candidate-interaction.types";
import type { WorkflowActor } from "@/features/workflow/types/workflow.types";
import { buildActivityTimelineEvents } from "@/features/candidates/utils/activity-timeline-mock";
import {
  POSITION_OPTIONS,
  RECRUITER_OPTIONS,
} from "@/features/candidates/constants/mock-candidates";
import { RISK_REASONS, getRiskReason } from "@/features/candidates/constants/risk-reasons";
import type {
  Candidate,
  CandidateDocument,
  CandidateRisk,
  CandidateSource,
  CandidateStage,
  CandidateTimelineEvent,
} from "@/features/candidates/types/candidate.types";
import { INITIAL_DEPARTMENTS } from "@/features/positions/constants/mock-positions";
import type { CandidateFieldFormValues, CandidateFieldRule } from "@/features/candidate-fields/types/candidate-fields.types";
import { buildCandidatePatchFromFormValues } from "@/features/candidate-fields/utils/apply-candidate-field-rules";
import {
  ensureCandidateNameFields,
  resolveCandidateNameFields,
} from "@/features/candidates/utils/candidate-name";
import { normalizeKeywords } from "@/features/candidates/utils/candidate-keywords";

const AVATAR_COLORS = [
  "bg-info",
  "bg-primary",
  "bg-[#a855f7]",
  "bg-warning",
  "bg-success",
  "bg-destructive/80",
  "bg-muted-foreground",
] as const;

const STAGES: CandidateStage[] = [
  "applied",
  "interview",
  "hm_interview",
  "security_check",
  "offer",
  "onboarding",
  "hired",
  "rejected",
];

const RISKS: CandidateRisk[] = ["not_risky", "moderate", "high"];

const CITIES = ["Kyiv", "Lviv", "Odesa", "Kharkiv", "Dnipro", "Vinnytsia"] as const;
const DISTRICTS = [
  "Pechersk",
  "Sykhiv",
  "Podil",
  "Holosiiv",
  "Shevchenkivskyi",
  "Prymorskyi",
] as const;

const FIRST_NAMES = [
  "Olena", "Andrii", "Maria", "Viktor", "Yulia", "Dmytro", "Natalia", "Serhii",
  "Iryna", "Pavlo", "Hanna", "Oleksandr", "Kateryna", "Bohdan", "Tetiana",
  "Mykhailo", "Sofiia", "Roman", "Viktoriia", "Ihor", "Anastasiia", "Volodymyr",
  "Liudmyla", "Artem", "Olha", "Maksym", "Yaroslav", "Alina", "Denys", "Khrystyna",
] as const;

const LAST_NAMES = [
  "Kovalenko", "Shevchenko", "Bondarenko", "Petrenko", "Melnyk", "Ivanov",
  "Tkachenko", "Kravchenko", "Lysenko", "Moroz", "Savchenko", "Koval",
  "Romanenko", "Marchenko", "Ponomarenko", "Boyko", "Tkachuk", "Rudenko",
  "Polishchuk", "Zakharchenko", "Klymenko", "Horbenko", "Sydorenko",
  "Melnychuk", "Pavlenko",
] as const;

const EXPERIENCE_TEMPLATES = [
  "5+ years in frontend development with React, TypeScript, and Next.js. Led migration of legacy dashboard to modern stack at previous company.",
  "3 years as product manager owning roadmap for B2B SaaS platform. Strong stakeholder management and agile delivery experience.",
  "UX designer with portfolio across fintech and healthcare. Expert in design systems, user research, and Figma prototyping.",
  "DevOps engineer experienced with AWS, Kubernetes, CI/CD pipelines, and infrastructure as code using Terraform.",
  "Data analyst skilled in SQL, Python, and Looker. Built reporting pipelines supporting executive hiring decisions.",
] as const;

function pick<T>(items: readonly T[], index: number): T {
  return items[index % items.length];
}

function buildRiskReasons(risk: CandidateRisk, fullName: string): string[] {
  const pool = RISK_REASONS[risk];
  const base = fullName.length % pool.length;
  return [
    pool[base],
    pool[(base + 1) % pool.length],
  ];
}

const REFERRAL_EMPLOYEES = [
  "Іван Петренко",
  "Olena Kovalenko",
  "Andrii Shevchenko",
  "Maria Bondarenko",
  "Serhii Tkachenko",
  "Natalia Melnyk",
] as const;

function buildSourceFields(index: number): {
  source: CandidateSource;
  referralEmployeeName?: string;
  referralDepartment?: string;
  referralNotes?: string;
} {
  const source = pick(CANDIDATE_SOURCE_OPTIONS, index + 1);

  if (source !== "referral") {
    return { source };
  }

  return {
    source,
    referralEmployeeName: pick(REFERRAL_EMPLOYEES, index),
    referralDepartment: pick(INITIAL_DEPARTMENTS, index).name,
    referralNotes:
      index % 3 === 0 ? "Referred after internal team meeting." : undefined,
  };
}

function formatDocumentUploadedAt(daysAgo: number, index: number): string {
  const offset = Number.isFinite(index) ? index : 0;
  const date = subDays(new Date(), daysAgo + offset);

  if (!Number.isFinite(date.getTime())) {
    return format(new Date(), "yyyy-MM-dd");
  }

  return format(date, "yyyy-MM-dd");
}

function buildDocuments(index: number, fullName: string, recruiter: string): CandidateDocument[] {
  const slug = (fullName ?? "unknown").toLowerCase().replace(/\s+/g, "_");
  const uploadedBy = recruiter ?? "Unassigned";
  const docs: Omit<CandidateDocument, "id">[] = [
    {
      type: "cv",
      label: "CV",
      fileName: `${slug}_cv.pdf`,
      mimeType: "application/pdf",
      uploadedAt: formatDocumentUploadedAt(32, index),
      uploadedBy,
      verificationStatus: "verified",
    },
    {
      type: "passport",
      label: "Passport",
      fileName: `${slug}_passport.pdf`,
      mimeType: "application/pdf",
      uploadedAt: formatDocumentUploadedAt(30, index),
      uploadedBy,
      verificationStatus: "verified",
    },
    {
      type: "tax_number",
      label: "Tax Number",
      fileName: `${slug}_tax_number.pdf`,
      mimeType: "application/pdf",
      uploadedAt: formatDocumentUploadedAt(25, index),
      uploadedBy,
      verificationStatus: "verified",
    },
    {
      type: "reserve_plus",
      label: "Reserve+",
      fileName: `${slug}_reserve_plus.pdf`,
      mimeType: "application/pdf",
      uploadedAt: formatDocumentUploadedAt(20, index),
      uploadedBy,
      verificationStatus: Number.isFinite(index) && index % 3 === 0 ? "pending" : "verified",
    },
  ];

  const docIndex = Number.isFinite(index) ? index : 0;
  return docs.map((doc, i) => ({ ...doc, id: `doc-${docIndex}-${i}` }));
}

function buildTimeline(stage: CandidateStage, createdAt: string, index: number): CandidateTimelineEvent[] {
  const events: CandidateTimelineEvent[] = [
    {
      id: `tl-${index}-1`,
      title: "Candidate Created",
      description: "Profile added to recruitment pipeline",
      date: createdAt,
    },
  ];

  const stageEvents: Partial<Record<CandidateStage, CandidateTimelineEvent>> = {
    interview: {
      id: `tl-${index}-2`,
      title: "Interview Scheduled",
      description: "First-round interview booked with hiring manager",
      date: format(subDays(new Date(createdAt), -3), "yyyy-MM-dd"),
    },
    security_check: {
      id: `tl-${index}-3`,
      title: "Security Check",
      description: "Background verification process initiated",
      date: format(subDays(new Date(createdAt), -7), "yyyy-MM-dd"),
    },
    offer: {
      id: `tl-${index}-4`,
      title: "Offer",
      description: "Offer letter prepared and sent for review",
      date: format(subDays(new Date(createdAt), -12), "yyyy-MM-dd"),
    },
    hired: {
      id: `tl-${index}-5`,
      title: "Hired",
      description: "Candidate accepted offer and onboarding scheduled",
      date: format(subDays(new Date(createdAt), -18), "yyyy-MM-dd"),
    },
  };

  const order: CandidateStage[] = [
    "interview",
    "hm_interview",
    "security_check",
    "offer",
    "onboarding",
    "hired",
  ];
  const stageIndex = order.indexOf(stage);
  const includeUpTo = stage === "rejected" ? Math.max(0, stageIndex) : stageIndex;

  order.slice(0, includeUpTo + 1).forEach((s) => {
    const event = stageEvents[s];
    if (event) events.push(event);
  });

  if (stage === "applied") {
    return events;
  }

  return events.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
}

export function getInitials(fullName: string): string {
  return fullName
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

export function isNewCandidate(createdAt: string, days = 3): boolean {
  const created = new Date(createdAt);
  const threshold = subDays(new Date(), days);
  return created >= threshold;
}

export function enrichCandidate(
  base: Omit<
    Candidate,
    "experience" | "documents" | "timeline" | "activityTimeline" | "interactions" | "riskReasons" | "automation"
  >,
  index: number
): Candidate {
  const normalized = ensureCandidateNameFields(base);
  const riskReasons = buildRiskReasons(normalized.risk, normalized.fullName);
  return {
    ...normalized,
    riskReason: riskReasons[0],
    riskReasons,
    experience: pick(EXPERIENCE_TEMPLATES, index),
    documents: buildDocuments(index, base.fullName, base.recruiter),
    timeline: buildTimeline(base.stage, base.createdAt, index),
    activityTimeline: buildActivityTimelineEvents(base),
    interactions: [],
    automation: { ...DEFAULT_AUTOMATION_STATE },
  };
}

export function createCandidateFromFormValues(
  values: CandidateFieldFormValues,
  rules: CandidateFieldRule[],
  options: {
    resume?: CandidateDocument;
    actor?: WorkflowActor;
    base?: string;
    position?: string;
    vacancyId?: string;
    createdFrom?: string;
  } = {}
): { candidate: Candidate; warnings: string[] } {
  const { patch, warnings } = buildCandidatePatchFromFormValues(values, rules);
  const id = `new-${Date.now()}`;
  const fullName = patch.fullName ?? "Unknown";
  const risk = patch.risk || "not_risky";
  const riskReasons =
    patch.riskReasons && patch.riskReasons.length > 0
      ? patch.riskReasons
      : buildRiskReasons(risk, fullName);

  const selectedBase =
    options.base ??
    (patch.fieldValues?.base as string | undefined) ??
    DEFAULT_CANDIDATE_BASE_ID;
  const keywords = normalizeKeywords(
    (patch.fieldValues?.keywords as string[] | undefined) ??
      (values.keywords as string[] | undefined) ??
      []
  );
  const createdAt = new Date().toISOString();
  const interactions: CandidateInteraction[] = [
    {
      id: `interaction-${id}-created`,
      candidateId: id,
      type: "candidate_created",
      actorId: options.actor?.userId ?? "system",
      actorName: options.actor?.userName ?? "System",
      createdAt,
      stage: "created",
      details: options.resume ? "Resume attached at creation" : undefined,
    },
  ];

  return {
    candidate: {
      id,
      base: selectedBase,
      ...resolveCandidateNameFields(fullName, patch),
      initials: getInitials(fullName),
      age: patch.age ?? 0,
      phone: patch.phone ?? "",
      email: patch.email ?? "",
      position: options.position ?? patch.position ?? POSITION_OPTIONS[0],
      ...(options.vacancyId ? { vacancyId: options.vacancyId } : {}),
      recruiter: patch.recruiter ?? RECRUITER_OPTIONS[0],
      stage: "created",
      risk,
      riskReason: riskReasons[0],
      riskReasons,
      city: patch.city ?? "",
      district: patch.district ?? "",
      availableFrom: "",
      notes: patch.notes,
      source: patch.source,
      referralEmployeeName: patch.referralEmployeeName,
      keywords,
      fieldValues: { ...(patch.fieldValues ?? {}), base: selectedBase, keywords },
      documents: options.resume ? [options.resume] : [],
      timeline: [],
      activityTimeline: [],
      interactions,
      experience: patch.experience ?? "",
      automation: { ...DEFAULT_AUTOMATION_STATE },
      createdAt,
      createdFrom: options.createdFrom ?? "manual",
      avatarColor: AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)],
    },
    warnings,
  };
}

export function generateMockCandidates(count = 254): Candidate[] {
  return Array.from({ length: count }, (_, index) => {
    const firstName = pick(FIRST_NAMES, index);
    const lastName = pick(LAST_NAMES, index + 7);
    const fullName = `${firstName} ${lastName}`;
    const stage = pick(STAGES, index + 3);
    const risk = pick(RISKS, index + 11);
    const dayOffset = index % 90;

    const base = {
      id: String(index + 1),
      base: index % 3 === 0 ? "dec_1" : DEFAULT_CANDIDATE_BASE_ID,
      keywords: [],
      ...resolveCandidateNameFields(fullName),
      initials: getInitials(fullName),
      age: 22 + (index % 18),
      phone: `+380 ${String(50 + (index % 49)).padStart(2, "0")} ${String(100 + (index % 900)).padStart(3, "0")} ${String(1000 + (index % 9000)).padStart(4, "0")}`,
      email: `${firstName.toLowerCase()}.${lastName.toLowerCase()}@email.ua`,
      position: pick(POSITION_OPTIONS, index),
      recruiter: pick(RECRUITER_OPTIONS, index + 2),
      stage,
      risk,
      riskReason: getRiskReason(risk, fullName),
      city: pick(CITIES, index),
      district: pick(DISTRICTS, index + 5),
      availableFrom: format(subDays(new Date(), dayOffset - 14), "yyyy-MM-dd"),
      notes: index % 4 === 0 ? "Strong communication skills noted during screening." : undefined,
      createdAt: format(subDays(new Date(), dayOffset), "yyyy-MM-dd"),
      createdFrom: "manual",
      avatarColor: pick(AVATAR_COLORS, index),
      ...buildSourceFields(index),
    };

    return enrichCandidate(base, index);
  });
}

export const INITIAL_MOCK_CANDIDATES = generateMockCandidates(254);
