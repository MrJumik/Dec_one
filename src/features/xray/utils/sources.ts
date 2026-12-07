import type { XRaySearchMode } from "@/features/xray/utils/modes";

export const XRAY_SOURCE_IDS = [
  "work-ua",
  "robota-ua",
  "linkedin",
  "djinni",
  "dou",
  "jooble",
  "github",
  "facebook",
  "instagram",
  "threads",
  "web",
] as const;

export type XRaySourceId = (typeof XRAY_SOURCE_IDS)[number];

export type XRayUrlRule =
  | "path-keep"
  | "github-user"
  | "github-org"
  | "linkedin-in"
  | "linkedin-company";

export interface XRaySearchSource {
  id: XRaySourceId;
  label: string;
  site: string;
  extraQuery?: string;
  keepPathIncludes?: string[];
  rejectPathIncludes?: string[];
  rejectHosts?: string[];
  urlRule?: XRayUrlRule;
}

const CANDIDATE_SOURCES: XRaySearchSource[] = [
  {
    id: "work-ua",
    label: "Work.ua",
    site: "work.ua/resumes/",
    rejectPathIncludes: ["/jobs/", "/job/", "/vacancies/", "/vacancy/", "/employer/"],
  },
  {
    id: "robota-ua",
    label: "Robota.ua",
    site: "robota.ua/candidates",
    rejectPathIncludes: ["/vacancy", "/vacancies", "/job/"],
  },
  {
    id: "linkedin",
    label: "LinkedIn",
    site: "linkedin.com/in/",
    urlRule: "linkedin-in",
    rejectPathIncludes: ["/jobs/", "/company/", "/school/"],
  },
  {
    id: "github",
    label: "GitHub",
    site: "github.com",
    extraQuery:
      "-inurl:/issues -inurl:/pull -inurl:/marketplace -inurl:/topics -inurl:/search",
    urlRule: "github-user",
    rejectPathIncludes: [
      "/issues/",
      "/pull/",
      "/pulls/",
      "/topics/",
      "/marketplace/",
      "/search/",
    ],
  },
];

const COMPANY_SOURCES: XRaySearchSource[] = [
  {
    id: "linkedin",
    label: "LinkedIn",
    site: "linkedin.com/company/",
    extraQuery: "-inurl:/in/",
    urlRule: "linkedin-company",
    rejectPathIncludes: ["/jobs/", "/in/"],
  },
  {
    id: "github",
    label: "GitHub",
    site: "github.com/orgs/",
    urlRule: "github-org",
    keepPathIncludes: ["/orgs/"],
  },
  {
    id: "dou",
    label: "DOU",
    site: "jobs.dou.ua/companies",
    keepPathIncludes: ["/companies"],
  },
  {
    id: "web",
    label: "Веб",
    site: "",
  },
];

const SOCIAL_SOURCES: XRaySearchSource[] = [
  { id: "facebook", label: "Facebook", site: "facebook.com" },
  { id: "instagram", label: "Instagram", site: "instagram.com" },
  { id: "threads", label: "Threads", site: "threads.net" },
];

const MODE_SOURCES: Record<XRaySearchMode, XRaySearchSource[]> = {
  candidates: CANDIDATE_SOURCES,
  companies: COMPANY_SOURCES,
  social: SOCIAL_SOURCES,
};

export const XRAY_SOURCE_LABELS: Record<XRaySourceId, string> = {
  "work-ua": "Work.ua",
  "robota-ua": "Robota.ua",
  linkedin: "LinkedIn",
  djinni: "Djinni",
  dou: "DOU",
  jooble: "Jooble",
  github: "GitHub",
  facebook: "Facebook",
  instagram: "Instagram",
  threads: "Threads",
  web: "Веб",
};

/** Hosts that the server is ever allowed to probe for availability checks. */
export const XRAY_ALLOWED_STATUS_HOSTS = [
  "work.ua",
  "robota.ua",
  "linkedin.com",
  "github.com",
  "jobs.dou.ua",
  "facebook.com",
  "instagram.com",
  "threads.net",
] as const;

export function getXRaySourcesForMode(mode: XRaySearchMode): XRaySearchSource[] {
  return MODE_SOURCES[mode];
}

export function getXRaySourceIdsForMode(mode: XRaySearchMode): XRaySourceId[] {
  return getXRaySourcesForMode(mode).map((source) => source.id);
}

export function getXRaySourceById(
  mode: XRaySearchMode,
  id: XRaySourceId
): XRaySearchSource | undefined {
  return getXRaySourcesForMode(mode).find((source) => source.id === id);
}

export const XRAY_SEARCH_SOURCES = CANDIDATE_SOURCES;

export function isXRaySourceId(value: unknown): value is XRaySourceId {
  return (
    typeof value === "string" &&
    (XRAY_SOURCE_IDS as readonly string[]).includes(value)
  );
}

export function getXRaySourcesByIds(
  mode: XRaySearchMode,
  ids: XRaySourceId[]
): XRaySearchSource[] {
  return ids
    .map((id) => getXRaySourceById(mode, id))
    .filter((source): source is XRaySearchSource => Boolean(source));
}

export function sanitizeXRaySourceIds(
  mode: XRaySearchMode,
  ids: unknown
): XRaySourceId[] {
  const allowed = new Set(getXRaySourceIdsForMode(mode));
  if (!Array.isArray(ids)) {
    return [];
  }

  const unique: XRaySourceId[] = [];
  for (const id of ids) {
    if (isXRaySourceId(id) && allowed.has(id) && !unique.includes(id)) {
      unique.push(id);
    }
  }
  return unique;
}

export function formatXRaySourceLabels(ids: XRaySourceId[]): string {
  return ids.map((id) => XRAY_SOURCE_LABELS[id] ?? id).join(" · ");
}
