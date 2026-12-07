import { CANDIDATE_BASES } from "@/features/candidates/constants/candidate-bases";
import type { Candidate, CandidateStage } from "@/features/candidates/types/candidate.types";
import { transliterateUkrainianToLatin } from "@/lib/transliteration/ukrainian-latin";

type SearchableCandidate = Pick<
  Candidate,
  | "fullName"
  | "fullNameEn"
  | "phone"
  | "email"
  | "position"
  | "recruiter"
  | "referralEmployeeName"
> &
  Partial<Pick<Candidate, "base" | "stage" | "keywords" | "source">>;

/**
 * Search labels intentionally contain both UI locales so a Ukrainian or
 * English query matches a stage/base even when the UI language differs.
 */
const STAGE_SEARCH_LABELS: Record<CandidateStage, readonly string[]> = {
  created: ["created", "found", "створений", "знайдені"],
  applied: ["applied", "shortlisted", "подано", "відібрані"],
  interview: ["interview", "інтерв'ю"],
  hm_interview: ["hm interview", "hiring manager", "співбесіда з hm", "співбесіда з менеджером"],
  security_check: ["security check", "перевірка безпеки"],
  offer: ["offer", "job offer", "оффер"],
  onboarding: ["onboarding", "оформлення"],
  hired: ["hired", "найнято"],
  rejected: ["rejected", "відхилено", "відмова"],
};

function normalize(value: string | undefined): string {
  return (value ?? "").trim().toLocaleLowerCase();
}

/**
 * One shared search vocabulary for the candidates table, pipeline, global
 * search and the server-side repository. Both scripts and every name part are
 * indexed so partial first/last-name searches work in either language.
 */
export function getCandidateSearchTerms(candidate: SearchableCandidate): string[] {
  const ukrainianName = normalize(candidate.fullName);
  const englishName = normalize(
    candidate.fullNameEn || transliterateUkrainianToLatin(candidate.fullName)
  );
  const base = CANDIDATE_BASES.find((entry) => entry.id === candidate.base);
  const stageLabels = candidate.stage ? STAGE_SEARCH_LABELS[candidate.stage] : [];

  const terms = [
    ukrainianName,
    englishName,
    ...ukrainianName.split(/\s+/),
    ...englishName.split(/\s+/),
    candidate.phone,
    candidate.email,
    candidate.position,
    candidate.recruiter,
    candidate.referralEmployeeName,
    candidate.base,
    ...(base ? [base.name, ...base.searchLabels] : []),
    candidate.stage,
    ...stageLabels,
    ...(candidate.keywords ?? []),
    candidate.source,
  ]
    .map(normalize)
    .filter(Boolean);

  return Array.from(new Set(terms));
}

/** Tokens used for server-side `ilike` filters. */
export function getCandidateSearchQueryTokens(query: string): string[] {
  return Array.from(
    new Set(
      normalize(query)
        .split(/\s+/)
        .map((token) => token.replace(/[\\%_(),]/g, "").trim())
        .filter(Boolean)
    )
  );
}

export function matchesCandidateSearch(candidate: SearchableCandidate, query: string): boolean {
  const tokens = normalize(query).split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return true;

  const terms = getCandidateSearchTerms(candidate);
  return tokens.every((token) => terms.some((term) => term.includes(token)));
}
