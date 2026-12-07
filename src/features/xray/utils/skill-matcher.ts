import { getXRaySkillLexicon } from "@/features/xray/utils/skill-aliases";

export interface XRaySkillMatchResult {
  mandatoryMatched: string[];
  optionalMatched: string[];
  mandatoryMissing: string[];
  relevanceScore: number;
  titleSkillHits: number;
  passesMandatory: boolean;
}

function normalizeText(value: string): string {
  return value
    .toLocaleLowerCase("uk")
    .replaceAll("ё", "е")
    .replaceAll("-", " ")
    .replaceAll(/\s+/g, " ");
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function containsTerm(haystack: string, term: string): boolean {
  const needle = normalizeText(term).trim();
  if (!needle) {
    return false;
  }

  if (needle.length <= 3) {
    const pattern = new RegExp(
      `(^|[^\\p{L}\\p{N}])${escapeRegExp(needle)}([^\\p{L}\\p{N}]|$)`,
      "iu"
    );
    return pattern.test(haystack);
  }

  return haystack.includes(needle);
}

function skillFound(haystack: string, skill: string): boolean {
  return getXRaySkillLexicon(skill).matching.some((alias) =>
    containsTerm(haystack, alias)
  );
}

export function matchXRaySkills(
  title: string,
  snippet: string,
  mandatorySkills: string[],
  optionalSkills: string[],
  searchPosition = 10
): XRaySkillMatchResult {
  const titleText = normalizeText(title);
  const allText = `${titleText} ${normalizeText(snippet)}`;

  const mandatoryMatched = mandatorySkills.filter((skill) =>
    skillFound(allText, skill)
  );
  const optionalMatched = optionalSkills.filter((skill) =>
    skillFound(allText, skill)
  );
  const mandatoryMissing = mandatorySkills.filter(
    (skill) => !mandatoryMatched.includes(skill)
  );
  const titleSkillHits = [...mandatoryMatched, ...optionalMatched].filter(
    (skill) => skillFound(titleText, skill)
  ).length;

  const positionBonus = Math.max(0, 6 - Math.min(searchPosition, 6));
  const titleBonus = titleSkillHits * 8;
  const relevanceScore =
    mandatoryMatched.length * 100 +
    optionalMatched.length * 15 +
    titleBonus +
    positionBonus;

  return {
    mandatoryMatched,
    optionalMatched,
    mandatoryMissing,
    relevanceScore,
    titleSkillHits,
    passesMandatory:
      mandatorySkills.length === 0 || mandatoryMissing.length === 0,
  };
}
