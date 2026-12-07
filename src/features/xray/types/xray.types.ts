import type { XRaySearchMode } from "@/features/xray/utils/modes";
import type { XRaySourceId } from "@/features/xray/utils/sources";

export const XRAY_SEARCH_PROVIDER_IDS = ["serper"] as const;

export type XRaySearchProviderId = (typeof XRAY_SEARCH_PROVIDER_IDS)[number];

export type XRayResultStatus = "live" | "unavailable" | "generated" | "unknown";

export type XRayResultKind =
  | "candidate"
  | "company"
  | "profile"
  | "post"
  | "comment"
  | "discussion"
  | "page";

export interface XRaySearchResult {
  id: string;
  title: string;
  url: string;
  domain: string;
  snippet: string;
  sourceId: XRaySourceId;
  sourceLabel: string;
  isAccessible: boolean | null;
  isGeneratedSnapshot: boolean;
  status: XRayResultStatus;
  searchPage: number;
  matchedSkills: string[];
  mandatoryMatchedSkills: string[];
  optionalMatchedSkills: string[];
  relevanceScore: number;
  vacancyScore: number;
  isCandidate: boolean;
  searchQuery: string;
  kind: XRayResultKind;
  matchReasons: string[];
}

export interface XRaySearchFilters {
  name: string;
  skills: string[];
  mandatorySkills: string[];
  optionalSkills: string[];
  exactMandatorySkills: boolean;
  exactOptionalSkills: boolean;
  locations: string[];
  sources: XRaySourceId[];
  mode: XRaySearchMode;
  excludeKeywords: string[];
}

export interface XRayHistoryItem {
  id: string;
  name: string;
  skills: string[];
  mandatorySkills: string[];
  optionalSkills: string[];
  exactMandatorySkills: boolean;
  exactOptionalSkills: boolean;
  locations: string[];
  sources: XRaySourceId[];
  createdAt: string;
  mode: XRaySearchMode;
  excludeKeywords: string[];
}

export interface XRayGeneratedQuery {
  sourceId: XRaySourceId;
  sourceLabel: string;
  query: string;
}

export interface XRaySourceSearchError {
  sourceId: XRaySourceId;
  sourceLabel: string;
  code: string;
  message: string;
}

export interface XRaySearchResponse {
  provider: XRaySearchProviderId;
  filters: XRaySearchFilters;
  generatedQueries: XRayGeneratedQuery[];
  results: XRaySearchResult[];
  resultCount: number;
  durationMs: number;
  sourcePages: Record<XRaySourceId, number>;
  exhaustedSources: XRaySourceId[];
  sourceErrors: XRaySourceSearchError[];
  hasMore: boolean;
  reachedProviderLimit: boolean;
}

export interface XRaySearchProviderOption {
  id: XRaySearchProviderId;
  label: string;
}

export const XRAY_SEARCH_PROVIDER_OPTIONS: XRaySearchProviderOption[] = [
  { id: "serper", label: "Serper" },
];

export function isXRaySearchProviderId(value: unknown): value is XRaySearchProviderId {
  return (
    typeof value === "string" &&
    (XRAY_SEARCH_PROVIDER_IDS as readonly string[]).includes(value)
  );
}

export const XRAY_ANALYTICS_EVENT_TYPES = [
  "search",
  "result_open",
  "original_open",
] as const;

export type XRayAnalyticsEventType = (typeof XRAY_ANALYTICS_EVENT_TYPES)[number];

export interface XRayAnalyticsFilters {
  name: string;
  locations: string[];
  sources: string[];
  mandatorySkillsCount: number;
  excludeKeywordsCount: number;
}

export interface XRayAnalyticsEvent {
  ts: string;
  type: XRayAnalyticsEventType;
  sessionId?: string;
  queryHash?: string;
  mode?: string;
  resultId?: string;
  url?: string;
  sourceId?: string;
  sourceLabel?: string;
  searchPage?: number;
  position?: number;
  relevanceScore?: number;
  matchReasons?: string[];
  filters?: XRayAnalyticsFilters;
  resultCount?: number;
  durationMs?: number;
}

export interface XRayAnalyticsSourceSummary {
  sourceId: string;
  searches: number;
  opens: number;
  originalOpens: number;
}

export interface XRayAnalyticsRange {
  from: string;
  to: string;
}

export interface XRayAnalyticsSummary {
  total: number;
  byType: Record<string, number>;
  searches: number;
  resultOpens: number;
  originalOpens: number;
  uniqueQueries: number;
  totalResultsFound: number;
  avgResultsPerSearch: number | null;
  avgDurationMs: number | null;
  topOpened: XRayAnalyticsSourceSummary[];
  lastEventAt: string | null;
}
