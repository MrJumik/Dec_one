function normalizeKeywordValue(value: string): string {
  return value.trim().replace(/\s+/g, " ");
}

/** Keywords are unique case-insensitively, but keep the first entered spelling. */
export function normalizeKeywords(values: readonly string[] | undefined | null): string[] {
  const seen = new Set<string>();
  const result: string[] = [];

  for (const raw of values ?? []) {
    const keyword = normalizeKeywordValue(String(raw));
    if (!keyword) continue;
    const key = keyword.toLocaleLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(keyword);
  }

  return result;
}

/**
 * Curated technical vocabulary used only when a source (bridge payload or a
 * resume without a skills section) has no explicit keywords. A term is emitted
 * only when it is present in the supplied text, including common inflections.
 */
const DERIVED_KEYWORD_TERMS = [
  "SMD",
  "SMT",
  "PCBA",
  "PCB",
  "IPC-A-610",
  "AutoCAD",
  "Autodesk Inventor",
  "Altium Designer",
  "KiCad",
  "Microchip",
  "Electronics",
  "Diagnostic",
  "Diagnostics",
  "Quality",
  "Repair",
  "Testing",
  "Automation",
  "PLC",
  "SCADA",
  "CNC",
  "CAD",
  "CAM",
  "MS Office",
  "1С",
  "SQL",
  "PostgreSQL",
  "MySQL",
  "MongoDB",
  "React",
  "TypeScript",
  "Node.js",
  "Python",
  "AWS",
  "Azure",
  "Docker",
  "Kubernetes",
  "Git",
  "Figma",
  "Playwright",
  "мікроконтролер",
  "мікроконтроллер",
  "електроніка",
  "електронний",
  "радіоелектроніка",
  "радіоелектронний",
  "осцилограф",
  "мультиметр",
  "пайка",
  "монтаж",
  "діагностика",
  "якість",
  "ремонт",
  "випробування",
  "налагодження",
  "автоматика",
  "конструкторська документація",
  "блок живлення",
] as const;

const DERIVED_ACRONYM_PATTERN = /\b(?:[A-Z][A-Z0-9+#.-]{1,11}|1[CS])\b/g;
const DERIVED_ACRONYM_STOP_WORDS = new Set([
  "AT",
  "CV",
  "DEC",
  "ID",
  "INC",
  "IT",
  "LLC",
  "LTD",
  "OK",
  "ONE",
  "PHP",
  "UI",
  "UK",
  "URL",
  "US",
  "UA",
  "UUID",
  "WWW",
]);

const CYRILLIC_SUFFIXES = [
  "ами",
  "ями",
  "ів",
  "ий",
  "ій",
  "ою",
  "єю",
  "ах",
  "ям",
  "ом",
  "ем",
  "ов",
  "ев",
  "их",
  "у",
  "ю",
  "а",
  "я",
  "е",
  "і",
  "и",
  "ь",
  "ї",
].sort((left, right) => right.length - left.length);

const MAX_DERIVED_KEYWORDS = 24;

function keywordRoot(token: string): string {
  let value = token
    .toLocaleLowerCase()
    .replace(/^[^\p{L}\p{N}]+/u, "")
    .replace(/[^\p{L}\p{N}]+$/u, "");
  if (!value) return "";

  if (/^\p{Script=Cyrillic}/u.test(value)) {
    const suffix = CYRILLIC_SUFFIXES.find(
      (candidate) => value.length - candidate.length >= 3 && value.endsWith(candidate)
    );
    if (suffix) value = value.slice(0, -suffix.length);
  } else {
    value = value.replace(/(?:['’]s|s)$/u, "");
  }

  return value;
}

function keywordTokens(value: string): string[] {
  return (
    value.match(/[\p{L}\p{N}][\p{L}\p{N}.+#'-]*/gu)?.map(keywordRoot).filter(Boolean) ?? []
  );
}

function containsDerivedTerm(haystack: string, term: string): boolean {
  const haystackTokens = keywordTokens(haystack);
  const termTokens = keywordTokens(term);
  if (termTokens.length === 0 || termTokens.length > haystackTokens.length) return false;

  for (let start = 0; start <= haystackTokens.length - termTokens.length; start += 1) {
    if (termTokens.every((token, index) => haystackTokens[start + index] === token)) {
      return true;
    }
  }

  return false;
}

/**
 * Deterministic keyword fallback for candidates created without an explicit
 * keyword list. Known field options keep their original spelling; other terms
 * are copied from the supplied text only when they match the curated
 * vocabulary or a bounded Latin acronym pattern.
 */
export function extractKeywordsFromFreeText(
  text: string,
  knownOptions: readonly string[] = []
): string[] {
  if (!text.trim()) return [];

  const found: string[] = [];
  const candidates = [...knownOptions, ...DERIVED_KEYWORD_TERMS];

  for (const term of candidates) {
    if (containsDerivedTerm(text, term)) found.push(term);
  }

  for (const rawAcronym of text.match(DERIVED_ACRONYM_PATTERN) ?? []) {
    const acronym = rawAcronym.trim();
    if (!acronym || DERIVED_ACRONYM_STOP_WORDS.has(acronym.toLocaleUpperCase())) continue;
    found.push(acronym);
  }

  return normalizeKeywords(found).slice(0, MAX_DERIVED_KEYWORDS);
}

export function addCandidateKeyword(values: readonly string[] | undefined, keyword: string): string[] {
  return normalizeKeywords([...(values ?? []), keyword]);
}

export function removeCandidateKeyword(values: readonly string[] | undefined, keyword: string): string[] {
  const target = keyword.toLocaleLowerCase();
  return (values ?? []).filter((entry) => entry.toLocaleLowerCase() !== target);
}

export function renameCandidateKeyword(
  values: readonly string[] | undefined,
  current: string,
  next: string
): string[] {
  const target = current.toLocaleLowerCase();
  const replacement = normalizeKeywordValue(next);
  if (!replacement) return [...(values ?? [])];

  return normalizeKeywords(
    (values ?? []).map((entry) => (entry.toLocaleLowerCase() === target ? replacement : entry))
  );
}

export function keywordMatches(values: readonly string[] | undefined, query: string): boolean {
  const tokens = query
    .toLocaleLowerCase()
    .split(/\s+/)
    .map((token) => token.replace(/[\\%_(),]/g, ""))
    .filter(Boolean);

  if (tokens.length === 0) return true;

  const haystack = (values ?? []).join(" ").toLocaleLowerCase();
  return tokens.every((token) => haystack.includes(token));
}

export function buildKeywordSearchText(values: readonly string[] | undefined): string | null {
  const text = normalizeKeywords(values).join(" | ");
  return text || null;
}
