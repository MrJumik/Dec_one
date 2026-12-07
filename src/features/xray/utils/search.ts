import {
  canonicalXRayUrl,
  xRayKindForMode,
} from "@/features/xray/utils/enrich";
import {
  XRayServiceError,
  toPublicXRayError,
} from "@/features/xray/utils/errors";
import { buildXRayQueries } from "@/features/xray/utils/query-builder";
import {
  inferXRaySocialKind,
  isAllowedXRayResultUrl,
} from "@/features/xray/utils/result-filter";
import {
  XRAY_MAX_SERPER_PAGE,
  XRAY_SERPER_PAGE_SIZE,
  searchWithSerper,
  type XRaySerperHit,
} from "@/features/xray/utils/serper";
import { matchXRaySkills } from "@/features/xray/utils/skill-matcher";
import {
  getXRaySourceById,
  type XRaySearchSource,
} from "@/features/xray/utils/sources";
import type {
  XRayGeneratedQuery,
  XRaySearchFilters,
  XRaySearchProviderId,
  XRaySearchResponse,
  XRaySearchResult,
  XRaySourceSearchError,
} from "@/features/xray/types/xray.types";
import {
  isLikelyXRayVacancy,
  xRayVacancyScore,
} from "@/features/xray/utils/vacancy-filter";
import { normalizeXRayQuery } from "@/features/xray/utils/validate";
import type { XRaySourceId } from "@/features/xray/utils/sources";

type XRaySearchExecution = Omit<XRaySearchResponse, "provider" | "durationMs">;

function sortByRelevance(results: XRaySearchResult[]): XRaySearchResult[] {
  return [...results].sort((left, right) => {
    if (right.relevanceScore !== left.relevanceScore) {
      return right.relevanceScore - left.relevanceScore;
    }
    if (
      right.mandatoryMatchedSkills.length !== left.mandatoryMatchedSkills.length
    ) {
      return (
        right.mandatoryMatchedSkills.length - left.mandatoryMatchedSkills.length
      );
    }
    return (
      right.optionalMatchedSkills.length - left.optionalMatchedSkills.length
    );
  });
}

/** Fetch one extra Serper page when the first pass returns only a handful of hits. */
const XRAY_AUTO_EXPAND_MIN_RESULTS = 25;
const XRAY_AUTO_EXPAND_MAX_PAGE = 2;

interface XRayHitCollectionContext {
  filters: XRaySearchFilters;
  source: XRaySearchSource;
  query: string;
  page: number;
  seenUrls: Set<string>;
  results: XRaySearchResult[];
  applyCandidatePipeline: boolean;
}

function collectXRayHits(
  hits: XRaySerperHit[],
  context: XRayHitCollectionContext
): void {
  const {
    filters,
    source,
    query,
    page,
    seenUrls,
    results,
    applyCandidatePipeline,
  } = context;
  const nameLower = filters.name.replaceAll('"', "").toLocaleLowerCase("uk").trim();
  const nameWords = nameLower ? nameLower.split(/\s+/).filter(Boolean) : [];

  for (const hit of hits) {
    const url = canonicalXRayUrl(hit.url);
    if (seenUrls.has(url) || !isAllowedXRayResultUrl(hit.url, source)) {
      continue;
    }

    const score = applyCandidatePipeline
      ? xRayVacancyScore(hit.title, hit.snippet, hit.url, source)
      : 0;
    if (
      applyCandidatePipeline &&
      isLikelyXRayVacancy(hit.title, hit.snippet, hit.url, source)
    ) {
      continue;
    }

    const matched = matchXRaySkills(
      hit.title,
      hit.snippet,
      applyCandidatePipeline ? filters.mandatorySkills : [],
      applyCandidatePipeline ? filters.optionalSkills : filters.skills,
      hit.position
    );
    const titleLower = hit.title.toLocaleLowerCase("uk");
    const snippetLower = hit.snippet.toLocaleLowerCase("uk");
    const exactRoleMatchInTitle = nameLower
      ? titleLower.includes(nameLower)
      : false;
    const partialRoleMatchInTitle = nameWords.some((word) =>
      titleLower.includes(word)
    );
    const roleMatchInSnippet = nameWords.some((word) =>
      snippetLower.includes(word)
    );
    const locationMatch = filters.locations.find((location) => {
      const value = location.toLocaleLowerCase("uk");
      return titleLower.includes(value) || snippetLower.includes(value);
    });
    const matchReasons: string[] = [];
    if (exactRoleMatchInTitle) {
      matchReasons.push("Роль у заголовку");
    } else if (partialRoleMatchInTitle) {
      matchReasons.push("Частина назви у заголовку");
    } else if (roleMatchInSnippet) {
      matchReasons.push("Роль в описі");
    }
    if (matched.mandatoryMatched.length > 0) {
      matchReasons.push(
        `Обов'язкові: ${matched.mandatoryMatched.join(", ")}`
      );
    }
    if (locationMatch) {
      matchReasons.push(`Локація: ${locationMatch}`);
    }
    const relevanceBoost =
      (exactRoleMatchInTitle
        ? 30
        : partialRoleMatchInTitle
          ? 16
          : roleMatchInSnippet
            ? 12
            : 0) + (locationMatch ? 8 : 0);

    if (applyCandidatePipeline && !matched.passesMandatory) {
      continue;
    }

    const haystack = `${hit.title} ${hit.snippet}`.toLocaleLowerCase("uk");
    const excludedHit = filters.excludeKeywords.find((keyword) =>
      haystack.includes(keyword.toLocaleLowerCase("uk"))
    );
    if (excludedHit) {
      continue;
    }

    seenUrls.add(url);
    results.push({
      id: `${url}-${page}`,
      title: hit.title,
      url: hit.url,
      domain: hit.domain,
      snippet: hit.snippet,
      sourceId: source.id,
      sourceLabel: source.label,
      isAccessible: null,
      isGeneratedSnapshot: false,
      status: "unknown",
      searchPage: page,
      matchedSkills: [
        ...matched.mandatoryMatched,
        ...matched.optionalMatched,
      ],
      mandatoryMatchedSkills: matched.mandatoryMatched,
      optionalMatchedSkills: matched.optionalMatched,
      relevanceScore: matched.relevanceScore + relevanceBoost,
      vacancyScore: score,
      isCandidate: applyCandidatePipeline,
      searchQuery: query,
      kind: xRayKindForMode(filters.mode, inferXRaySocialKind(hit.url)),
      matchReasons,
    });
  }
}

export async function runXRaySearch(
  provider: XRaySearchProviderId,
  filters: XRaySearchFilters,
  sourcePages: Partial<Record<XRaySourceId, number>> = {}
): Promise<XRaySearchExecution> {
  if (provider !== "serper") {
    throw new XRayServiceError(
      "INVALID_PROVIDER",
      "Обрана пошукова система недоступна.",
      400
    );
  }

  const generatedQueries: XRayGeneratedQuery[] = buildXRayQueries(filters);
  const seenUrls = new Set<string>();
  const results: XRaySearchResult[] = [];
  const nextSourcePages = { ...sourcePages } as Record<XRaySourceId, number>;
  const exhaustedSources: XRaySourceId[] = [];
  const sourceErrors: XRaySourceSearchError[] = [];
  const rawHitsBySource: Partial<Record<XRaySourceId, number>> = {};
  const rawHitsByQuery = new Map<string, number>();
  let lastError: unknown;
  let reachedProviderLimit = false;
  const applyCandidatePipeline = filters.mode === "candidates";

  for (const generated of generatedQueries) {
    const source = getXRaySourceById(filters.mode, generated.sourceId);
    if (!source) {
      continue;
    }

    const page = Math.max(1, sourcePages[generated.sourceId] ?? 1);
    nextSourcePages[generated.sourceId] = page;

    if (page > XRAY_MAX_SERPER_PAGE) {
      exhaustedSources.push(generated.sourceId);
      reachedProviderLimit = true;
      continue;
    }

    try {
      const query = normalizeXRayQuery(generated.query);
      const { hits } = await searchWithSerper(query, page, {
        sourceId: source.id,
        sourceLabel: source.label,
      });

      rawHitsBySource[source.id] =
        (rawHitsBySource[source.id] ?? 0) + hits.length;
      rawHitsByQuery.set(
        generated.query,
        (rawHitsByQuery.get(generated.query) ?? 0) + hits.length
      );

      if (page >= XRAY_MAX_SERPER_PAGE) {
        reachedProviderLimit = true;
        if (!exhaustedSources.includes(generated.sourceId)) {
          exhaustedSources.push(generated.sourceId);
        }
      }

      collectXRayHits(hits, {
        filters,
        source,
        query,
        page,
        seenUrls,
        results,
        applyCandidatePipeline,
      });
    } catch (error) {
      lastError = error;
      const publicError = toPublicXRayError(error);
      sourceErrors.push({
        sourceId: source.id,
        sourceLabel: source.label,
        code: publicError.code,
        message: publicError.message,
      });
    }
  }

  if (results.length === 0 && lastError) {
    throw lastError;
  }

  // Serper returns at most 10 organic hits per page. When a strict query fills
  // that page but filtering leaves only a few results, silently load one more
  // page for that source so a simple search does not look empty.
  if (results.length < XRAY_AUTO_EXPAND_MIN_RESULTS) {
    const expandedSources = new Set<XRaySourceId>();

    for (const generated of generatedQueries) {
      if (expandedSources.has(generated.sourceId)) {
        continue;
      }
      if (
        (rawHitsByQuery.get(generated.query) ?? 0) < XRAY_SERPER_PAGE_SIZE ||
        sourceErrors.some((item) => item.sourceId === generated.sourceId)
      ) {
        continue;
      }
      if ((sourcePages[generated.sourceId] ?? 1) !== 1) {
        continue;
      }

      const source = getXRaySourceById(filters.mode, generated.sourceId);
      if (!source) {
        continue;
      }

      const expandedPage = 2;
      if (expandedPage > XRAY_AUTO_EXPAND_MAX_PAGE || expandedPage > XRAY_MAX_SERPER_PAGE) {
        continue;
      }

      expandedSources.add(generated.sourceId);
      try {
        const query = normalizeXRayQuery(generated.query);
        const { hits } = await searchWithSerper(query, expandedPage, {
          sourceId: source.id,
          sourceLabel: source.label,
        });

        rawHitsBySource[source.id] =
          (rawHitsBySource[source.id] ?? 0) + hits.length;
        collectXRayHits(hits, {
          filters,
          source,
          query,
          page: expandedPage,
          seenUrls,
          results,
          applyCandidatePipeline,
        });
        nextSourcePages[source.id] = expandedPage;
      } catch {
        // Keep the first-page results visible; Load more can retry this page.
      }
    }
  }

  for (const generated of generatedQueries) {
    const failed = sourceErrors.some(
      (item) => item.sourceId === generated.sourceId
    );
    if (
      !failed &&
      (rawHitsBySource[generated.sourceId] ?? 0) === 0 &&
      !exhaustedSources.includes(generated.sourceId)
    ) {
      exhaustedSources.push(generated.sourceId);
    }
  }

  const ranked = applyCandidatePipeline ? sortByRelevance(results) : results;
  const hasMore =
    sourceErrors.length > 0 ||
    generatedQueries.some(
      (item) =>
        !exhaustedSources.includes(item.sourceId) &&
        (nextSourcePages[item.sourceId] ?? 1) < XRAY_MAX_SERPER_PAGE
    );

  return {
    filters,
    generatedQueries,
    results: ranked,
    resultCount: ranked.length,
    sourcePages: nextSourcePages,
    exhaustedSources,
    sourceErrors,
    hasMore,
    reachedProviderLimit: reachedProviderLimit && !hasMore,
  };
}
