import type { XRaySearchSource } from "@/features/xray/utils/sources";

const TITLE_VACANCY = [
  "вакансія",
  "вакансии",
  "vacancy",
  "job opening",
  "we are hiring",
  "we're hiring",
  "hiring now",
];

const SNIPPET_HIRING = [
  "ми шукаємо",
  "мы ищем",
  "компанія шукає",
  "job opening",
  "apply now",
  "we are hiring",
  "we're hiring",
];

function includesAny(text: string, needles: string[]): boolean {
  return needles.some((needle) => text.includes(needle));
}

function pathOf(url: string): string {
  try {
    return new URL(url).pathname.toLowerCase();
  } catch {
    return url.toLowerCase();
  }
}

function isSourceJobUrl(url: string, source: XRaySearchSource): boolean {
  if (source.id === "linkedin" || source.id === "github") {
    return false;
  }

  const path = pathOf(url);
  const needles = source.rejectPathIncludes ?? [];
  return needles.some((needle) => path.includes(needle.toLowerCase()));
}

export function xRayVacancyScore(
  title: string,
  snippet: string,
  url: string,
  source: XRaySearchSource
): number {
  if (source.id === "linkedin" || source.id === "github") {
    return 0;
  }

  const haystackTitle = title.toLocaleLowerCase("uk");
  const haystackSnippet = snippet.toLocaleLowerCase("uk");
  let score = 0;

  if (isSourceJobUrl(url, source)) {
    score += 3;
  }
  if (includesAny(haystackTitle, TITLE_VACANCY)) {
    score += 2;
  }
  if (includesAny(haystackSnippet, SNIPPET_HIRING)) {
    score += 2;
  }

  return score;
}

export function isLikelyXRayVacancy(
  title: string,
  snippet: string,
  url: string,
  source: XRaySearchSource
): boolean {
  if (source.id === "linkedin" || source.id === "github") {
    return false;
  }

  const haystackTitle = title.toLocaleLowerCase("uk");
  const haystackSnippet = snippet.toLocaleLowerCase("uk");
  const titleHit = includesAny(haystackTitle, TITLE_VACANCY);
  const snippetHit = includesAny(haystackSnippet, SNIPPET_HIRING);
  const urlHit = isSourceJobUrl(url, source);

  return (titleHit && snippetHit) || (titleHit && urlHit);
}
