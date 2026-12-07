import type { XRaySearchMode } from "@/features/xray/utils/modes";
import { getXRaySkillLexicon } from "@/features/xray/utils/skill-aliases";
import { getXRaySourcesByIds } from "@/features/xray/utils/sources";
import type {
  XRayGeneratedQuery,
  XRaySearchFilters,
} from "@/features/xray/types/xray.types";

export function formatXRaySearchTerm(term: string, exact: boolean): string {
  const clean = term.replaceAll('"', "").trim();
  if (!clean) {
    return "";
  }
  return exact ? `"${clean}"` : clean;
}

function formatTerms(terms: string[], exact: boolean): string[] {
  return terms
    .map((term) => formatXRaySearchTerm(term, exact))
    .filter(Boolean);
}

function formatDiscoveryGroup(skill: string): string {
  const terms = getXRaySkillLexicon(skill)
    .discovery.map((term) => formatXRaySearchTerm(term, true))
    .filter(Boolean);
  if (terms.length === 0) {
    return "";
  }
  return terms.length === 1 ? terms[0] : `(${terms.join(" OR ")})`;
}

function joinQueryParts(parts: Array<string | null | undefined>): string {
  return parts
    .filter((part): part is string => Boolean(part && part.trim()))
    .join(" ")
    .replaceAll(/\s+/g, " ")
    .trim();
}

function buildXRaySiteQuery(
  site: string,
  skillTerms: string[],
  locations: string[],
  extraQuery?: string
): string {
  return joinQueryParts([
    site ? `site:${site}` : null,
    extraQuery,
    ...skillTerms,
    ...locations.map((location) => location.replaceAll('"', "").trim()),
  ]);
}

function buildLegacyQuery(
  site: string,
  skills: string[],
  locations: string[],
  extraQuery?: string
): string {
  return joinQueryParts([
    site ? `site:${site}` : null,
    extraQuery,
    ...formatTerms(skills, false),
    ...locations.map((location) => location.replaceAll('"', "").trim()),
  ]);
}

export function buildXRayQueries(
  filters: XRaySearchFilters,
  mode: XRaySearchMode = filters.mode ?? "candidates"
): XRayGeneratedQuery[] {
  const sources = getXRaySourcesByIds(mode, filters.sources);

  if (mode !== "candidates") {
    const excludePart = (filters.excludeKeywords ?? [])
      .map((keyword) => `-${formatXRaySearchTerm(keyword, true)}`)
      .join(" ");

    return sources.map((source) => ({
      sourceId: source.id,
      sourceLabel: source.label,
      query: joinQueryParts([
        buildLegacyQuery(
          source.site,
          filters.skills,
          filters.locations,
          source.extraQuery
        ),
        excludePart,
      ]),
    }));
  }

  const mandatoryTerms = formatTerms(
    filters.mandatorySkills,
    filters.exactMandatorySkills
  );
  const optionalTerms = formatTerms(
    filters.optionalSkills,
    filters.exactOptionalSkills
  );
  const excludePart = (filters.excludeKeywords ?? [])
    .map((keyword) => `-${formatXRaySearchTerm(keyword, true)}`)
    .filter(Boolean)
    .join(" ");
  const queries: XRayGeneratedQuery[] = [];

  for (const source of sources) {
    const combinedExtra = [source.extraQuery, excludePart]
      .filter(Boolean)
      .join(" ");
    const primary = buildXRaySiteQuery(
      source.site,
      mandatoryTerms,
      filters.locations,
      combinedExtra
    );
    if (primary) {
      queries.push({
        sourceId: source.id,
        sourceLabel: source.label,
        query: primary,
      });
    }

    const discoveryTerms = filters.mandatorySkills
      .map(formatDiscoveryGroup)
      .filter(Boolean);
    const hasDiscoveryExpansion = discoveryTerms.some((term) =>
      term.includes(" OR ")
    );
    if (hasDiscoveryExpansion) {
      const discoveryQuery = buildXRaySiteQuery(
        source.site,
        discoveryTerms,
        filters.locations,
        combinedExtra
      );
      if (discoveryQuery && discoveryQuery !== primary) {
        queries.push({
          sourceId: source.id,
          sourceLabel: source.label,
          query: discoveryQuery,
        });
      }
    }

    if (optionalTerms.length > 0) {
      const additional = buildXRaySiteQuery(
        source.site,
        [...mandatoryTerms, ...optionalTerms],
        filters.locations,
        combinedExtra
      );
      if (additional && additional !== primary) {
        queries.push({
          sourceId: source.id,
          sourceLabel: source.label,
          query: additional,
        });
      }
    }
  }

  return queries;
}
