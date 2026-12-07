import type {
  CandidateFieldDefinition,
  CandidateFieldFormValues,
} from "@/features/candidate-fields/types/candidate-fields.types";
import {
  extractKeywordsFromFreeText,
  normalizeKeywords,
} from "@/features/candidates/utils/candidate-keywords";
import { splitCandidateNameParts } from "@/features/candidates/utils/candidate-name-parts";
import type { CvExtractionResult } from "@/features/candidates/types/cv-import.types";
import { canonicalizePhone } from "@/lib/duplicate-detection/normalize-phone";
import {
  detectNameScript,
  transliterateLatinToUkrainian,
} from "@/lib/transliteration/latin-ukrainian";
import { transliterateUkrainianToLatin } from "@/lib/transliteration/ukrainian-latin";

/** Sections excluded from the create form; they are not meaningful "unmatched" fields. */
const NON_FORM_REQUIRED_KEYS = new Set(["stage", "risk", "notes", "age", "birthDate"]);

const EMAIL_PATTERN = /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/gi;
const PHONE_PATTERN = /\+?\d[\d\s().-]{5,}\d/g;
const PHONE_LABEL_PATTERN = /(?:phone|tel(?:ephone)?|mobile|cell|телефон|моб\.?|тел\.?)/i;
const BIRTH_DATE_PATTERN =
  /(?:birth\s*date|date\s*of\s*birth|born|дата\s*народження)(?![\p{L}])\s*[:\-–—]?\s*(\d{1,2}[./-]\d{1,2}[./-]\d{2,4})/iu;
const AGE_LABEL_PATTERN =
  /(?:^|[^\p{L}])(?:age|вік)(?![\p{L}])\s*[:\-–—]?\s*(\d{1,2})\b/iu;
const AGE_SUFFIX_PATTERN =
  /\b(\d{1,2})\s*(?:years?\s*old|років|роки|року)(?![\p{L}])/iu;
const TAX_NUMBER_PATTERN =
  /(?:ІПН|ІНН|РНОКПП|податков\w*\s+номер|tax\s*(?:id|number)|tin)(?![\p{L}])\s*[:\-–—#№]?\s*(\d{10}|\d{12})(?!\d)/iu;

const NAME_LABEL_PATTERN =
  /^\s*(?:ПІБ|П\.?І\.?Б\.?|ФІО|Ф\.?І\.?О\.?|Full\s*name|Name|Ім'я\s*(?:та|і)\s*прізвище)\s*[:\-–—]?\s*(.+?)\s*$/iu;
const NON_NAME_LINE_PATTERN =
  /^(?:cv|resume|résumé|curriculum\s+vitae|резюме|profile|профіль|summary|про\s+себе|about\s+me|contact|контакти|experience|work\s+history|досвід|професійний\s+досвід|трудовий\s+досвід|skills?|навички|education|освіта|projects?|проєкти|languages?|мови|certificates?|сертифікати|page|сторінка)(?![\p{L}])/iu;
const NAME_WORD_PATTERN = /^[\p{L}][\p{L}'’ʼ-]*$/u;
const NAME_RUN_PATTERN =
  /(?:[А-ЯІЇЄҐ][А-Яа-яіїєґ'’ʼ-]+|[A-Z][A-Za-z'’-]+)(?:\s+(?:[А-ЯІЇЄҐ][А-Яа-яіїєґ'’ʼ-]+|[A-Z][A-Za-z'’-]+)){1,2}/gu;
const RESUME_HEADER_NAME_PATTERN =
  /(?:Резюме|Resume)\s+від\s+[^\n]*?(?:на\s+вакансію\s+)?[«"“][^»"”]*[»"”]\s+([\p{Lu}][\p{Ll}'’ʼ-]+(?:\s+[\p{Lu}][\p{Ll}'’ʼ-]+){1,2})\s*$/iu;

const NAME_STOP_WORDS = new Set([
  "cv",
  "competencies",
  "компетенції",
  "електротехніка",
  "resume",
  "résumé",
  "curriculum",
  "vitae",
  "резюме",
  "сторінка",
  "page",
  "summary",
  "profile",
  "профіль",
  "contact",
  "контакти",
  "experience",
  "досвід",
  "education",
  "освіта",
  "skills",
  "навички",
  "kyiv",
  "kiiv",
  "київ",
  "lviv",
  "львів",
  "ukraine",
  "україна",
  "gender",
  "стать",
  "citizenship",
  "громадянство",
  "languages",
  "мови",
  "англійська",
  "українська",
  "польська",
  "німецька",
  "maintenance",
  "управління",
  "системне",
]);

const GENERIC_TITLE_WORDS = new Set([
  "senior",
  "junior",
  "lead",
  "engineer",
  "developer",
  "manager",
  "coordinator",
  "specialist",
  "assistant",
  "operator",
  "technologist",
  "qa",
  "головний",
  "інженер",
  "технолог",
  "розробник",
  "менеджер",
  "координатор",
  "спеціаліст",
  "помічник",
  "оператор",
  "майстер",
  "складальник",
  "продавець",
]);

const KNOWN_GIVEN_NAMES = new Set([
  "олесандр",
  "олександра",
  "олена",
  "андрій",
  "богдан",
  "валентин",
  "владислав",
  "данило",
  "дмитро",
  "ігор",
  "ірина",
  "макс",
  "максим",
  "марія",
  "микола",
  "михайло",
  "олга",
  "ольга",
  "павло",
  "роман",
  "сергій",
  "софія",
  "тамара",
  "юрій",
  "юрі",
]);

const SURNAME_SUFFIXES = [
  "енко",
  "ченко",
  "нюк",
  "чук",
  "юк",
  "ук",
  "ун",
  "ів",
  "ов",
  "ев",
  "єв",
  "ик",
  "ий",
  "ій",
  "ська",
  "ський",
];

const EXPERIENCE_HEADING_PATTERN =
  /^(?:(?:professional|work)\s+)?(?:experience|history|досвід|професійний\s+досвід|трудовий\s+досвід)(?![\p{L}])/iu;
const SUMMARY_HEADING_PATTERN =
  /^(?:(?:professional)\s+)?(?:summary|profile|about\s+me|про\s+себе|про\s+мене|профіль)(?![\p{L}])/iu;
const SKILLS_HEADING_PATTERN =
  /^(?:core\s+(?:skills?|competencies)|key\s+skills?|technical\s+skills?|professional\s+skills?|ключові\s+компетенції|професійні\s+навички|знання\s+і\s+навички|skills?|навички)(?![\p{L}])/iu;
const SKILLS_LABEL_PATTERN =
  /^(?:core\s+(?:skills?|competencies)|key\s+skills?|technical\s+skills?|professional\s+skills?|ключові\s+компетенції|професійні\s+навички|знання\s+і\s+навички|skills?|навички)\s*[:\-–—]\s*(.+)$/iu;
const CONTACT_LINE_PATTERN =
  /(?:birth\s*date|date\s*of\s*birth|born|дата\s*народження|телефон|моб\.?|тел\.?|phone|mobile|email|ел\.?\s*пошта|адреса|address|city|місто|location|linkedin|telegram|viber|github|site|сайт)/iu;
const OTHER_SECTION_HEADING_PATTERN =
  /^(?:education|освіта|skills?|навички|знання\s+і\s+навички|ключові\s+компетенції|професійні\s+навички|core\s+(?:skills?|competencies)|key\s+skills?|experience|professional\s+experience|work\s+experience|work\s+history|досвід|професійний\s+досвід|трудовий\s+досвід|summary|professional\s+summary|profile|about\s+me|про\s+себе|про\s+мене|профіль|contacts?|контакти|projects?|проєкти|languages?|мови|знання\s+мов|certificates?|certifications?|сертифікати|додаткова\s+інформація|additional\s+information|personal\s+qualities|особисті\s+якості|selected\s+additional\s+experience)(?![\p{L}])/iu;

const MAX_DESCRIPTION_LENGTH = 1500;
const MAX_SKILLS = 24;

function compareValue(value: string): string {
  return value.toLocaleLowerCase().replace(/\s+/g, " ").trim();
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Match a full option only — never a substring such as "Kyivska" → "Kyiv". */
function containsExactOption(haystack: string, option: string): boolean {
  const needle = compareValue(option);
  if (!needle) return false;
  const pattern = new RegExp(
    `(^|[^\\p{L}\\p{N}])(${escapeRegExp(needle)})(?![\\p{L}\\p{N}])`,
    "u"
  );
  return pattern.test(compareValue(haystack));
}

function getOptions(
  fields: CandidateFieldDefinition[],
  key: string
): string[] {
  const field = fields.find((entry) => entry.key === key);
  return (field?.options ?? []).filter((option): option is string => typeof option === "string");
}

function findOption(
  text: string,
  options: string[],
  labelPattern?: RegExp
): string | undefined {
  if (labelPattern) {
    const labeledLine = text
      .split("\n")
      .map((line) => line.trim())
      .find((line) => labelPattern.test(line));
    if (labeledLine) {
      const fromLabel = options.find((option) => containsExactOption(labeledLine, option));
      if (fromLabel) return fromLabel;
    }
  }

  return options.find((option) => containsExactOption(text, option));
}

function extractEmail(text: string): string | undefined {
  return text.match(EMAIL_PATTERN)?.[0];
}

function extractPhone(text: string): string | undefined {
  const candidates: { value: string; score: number }[] = [];

  for (const line of text.split("\n")) {
    for (const match of line.matchAll(PHONE_PATTERN)) {
      const raw = match[0];
      const digits = raw.replace(/\D/g, "");
      if (digits.length < 9 || digits.length > 15) continue;

      const canonical = canonicalizePhone(raw);
      if (canonical.length < 9) continue;

      candidates.push({
        value: canonical,
        score:
          (PHONE_LABEL_PATTERN.test(line) ? 10 : 0) +
          (raw.startsWith("+") ? 2 : 0) +
          (digits.length >= 12 ? 1 : 0),
      });
    }
  }

  if (candidates.length === 0) return undefined;
  candidates.sort((left, right) => right.score - left.score);
  return candidates[0].value;
}

function isValidNameWords(
  words: string[],
  selectOptions: { positions: string[]; cities: string[]; skills: string[] }
): boolean {
  if (words.length < 2 || words.length > 4) return false;
  if (!words.every((word) => word.length >= 2 && NAME_WORD_PATTERN.test(word))) return false;

  const candidate = compareValue(words.join(" "));
  if (NON_NAME_LINE_PATTERN.test(candidate)) return false;

  return [
    ...selectOptions.positions,
    ...selectOptions.cities,
    ...selectOptions.skills,
  ].every((option) => compareValue(option) !== candidate);
}

function scoreNameRun(
  raw: string,
  selectOptions: { positions: string[]; cities: string[]; skills: string[] }
): number {
  const words = raw.trim().split(/\s+/).filter(Boolean);
  if (words.length < 2 || words.length > 3) return 0;
  if (words.some((word) => NAME_STOP_WORDS.has(compareValue(word)))) return 0;

  const normalized = compareValue(raw);
  if (NON_NAME_LINE_PATTERN.test(normalized)) return 0;
  if (
    [...selectOptions.positions, ...selectOptions.cities, ...selectOptions.skills].some(
      (option) => compareValue(option) === normalized
    )
  ) {
    return 0;
  }

  let score = words.length === 3 ? 5 : 3;
  if (detectNameScript(raw) === "cyrillic") score += 3;
  if (words.every((word) => word.length >= 3)) score += 1;
  if (words.some((word) => GENERIC_TITLE_WORDS.has(compareValue(word)))) score -= 8;

  return score;
}

function extractFullName(
  text: string,
  selectOptions: { positions: string[]; cities: string[]; skills: string[] }
): string | undefined {
  const lines = text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  for (const line of lines.slice(0, 10)) {
    const fromHeader = line.match(RESUME_HEADER_NAME_PATTERN)?.[1];
    if (fromHeader && isValidNameWords(fromHeader.split(/\s+/), selectOptions)) {
      return fromHeader;
    }
  }

  for (const line of lines) {
    const labeled = line.match(NAME_LABEL_PATTERN);
    if (!labeled) continue;

    const value = labeled[1].replace(/[,;|].*$/, "").trim();
    if (isValidNameWords(value.split(/\s+/), selectOptions)) return value;
  }

  for (const line of lines.slice(0, 30)) {
    const cleaned = line
      .replace(/^(?:Mr|Mrs|Ms|Пан|Пані)\.?\s+/i, "")
      .replace(/\s+/g, " ")
      .trim();
    if (isValidNameWords(cleaned.split(/\s+/), selectOptions)) return cleaned;
  }

  let best: { value: string; score: number; lineIndex: number } | null = null;
  for (const [lineIndex, line] of lines.slice(0, 30).entries()) {
    for (const match of line.matchAll(NAME_RUN_PATTERN)) {
      const value = match[0].replace(/[,.;|·:]+$/, "").trim();
      const score = scoreNameRun(value, selectOptions) - lineIndex * 0.25;
      if (score <= 0) continue;
      if (
        !best ||
        score > best.score ||
        (score === best.score && lineIndex < best.lineIndex)
      ) {
        best = { value, score, lineIndex };
      }
    }
  }

  return best?.value;
}

function looksLikeSurname(word: string): boolean {
  const lower = word.toLocaleLowerCase();
  return SURNAME_SUFFIXES.some((suffix) => lower.endsWith(suffix));
}

/** Splits a parsed name into create-form parts, keeping given name first. */
function splitExtractedNameParts(fullName: string): {
  firstName: string;
  lastName: string;
  patronymic?: string;
} {
  const words = fullName.trim().split(/\s+/).filter(Boolean);
  if (detectNameScript(fullName) !== "cyrillic" || words.length < 2) {
    return splitCandidateNameParts(fullName);
  }

  if (words.length >= 3) {
    return {
      lastName: words[0],
      firstName: words[1],
      patronymic: words.slice(2).join(" "),
    };
  }

  const givenNameFirst =
    KNOWN_GIVEN_NAMES.has(compareValue(words[0])) ||
    (!looksLikeSurname(words[0]) && looksLikeSurname(words[1]));

  return givenNameFirst
    ? { firstName: words[0], lastName: words[1] }
    : { firstName: words[1], lastName: words[0] };
}

/** Turns a parsed name into the split create-form fields and both name variants. */
function buildNameValues(fullName: string): Record<string, string> {
  const parts = splitExtractedNameParts(fullName);
  const primary = [parts.firstName, parts.lastName, parts.patronymic]
    .filter(Boolean)
    .join(" ");
  const english =
    detectNameScript(primary) === "latin"
      ? primary
      : transliterateUkrainianToLatin(primary) ||
        transliterateLatinToUkrainian(primary);

  return {
    fullName: primary,
    firstName: parts.firstName,
    lastName: parts.lastName,
    patronymic: parts.patronymic ?? "",
    fullNameEn: english,
    fullNameEnSource: "auto",
  };
}

function extractTaxNumber(text: string): string | undefined {
  const match = text.match(TAX_NUMBER_PATTERN);
  return match?.[1];
}

function extractBirthDate(text: string): string | undefined {
  const match = text.match(BIRTH_DATE_PATTERN);
  if (!match) return undefined;

  const [day, month, rawYear] = match[1].split(/[./-]/).map(Number);
  const year = rawYear < 100 ? 2000 + rawYear : rawYear;
  if (!day || !month || !year || month < 1 || month > 12 || day < 1 || day > 31) {
    return undefined;
  }

  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return undefined;
  }

  return date.toISOString().slice(0, 10);
}

function ageFromBirthDate(birthDate: string, now = new Date()): number | undefined {
  const [year, month, day] = birthDate.split("-").map(Number);
  let age = now.getFullYear() - year;
  if (now.getMonth() + 1 < month || (now.getMonth() + 1 === month && now.getDate() < day)) {
    age -= 1;
  }
  return age >= 18 && age <= 70 ? age : undefined;
}

function extractAge(text: string): { age?: number; birthDate?: string } {
  const birthDate = extractBirthDate(text);
  const fromLabel = Number(text.match(AGE_LABEL_PATTERN)?.[1]);
  const fromSuffix = Number(text.match(AGE_SUFFIX_PATTERN)?.[1]);
  const raw = Number.isFinite(fromLabel) ? fromLabel : fromSuffix;

  if (Number.isInteger(raw) && raw >= 18 && raw <= 70) {
    return { age: raw, ...(birthDate ? { birthDate } : {}) };
  }

  const age = birthDate ? ageFromBirthDate(birthDate) : undefined;
  return { age, ...(birthDate && age !== undefined ? { birthDate } : {}) };
}

/** Section headings are short labels; prose that merely starts with "skills" is not a heading. */
function isSectionHeading(line: string, pattern: RegExp): boolean {
  const value = line.trim();
  if (!value || value.length > 70 || /\d/.test(value) || /[.,;!?]$/.test(value)) {
    return false;
  }
  return pattern.test(value);
}

function extractSection(
  lines: string[],
  headingPattern: RegExp,
  stopPattern: RegExp = OTHER_SECTION_HEADING_PATTERN
): string | undefined {
  const starts = lines
    .map((line, index) => (isSectionHeading(line, headingPattern) ? index : -1))
    .filter((index) => index >= 0);

  for (const start of starts) {
    const remaining = lines.slice(start + 1);
    const stop = remaining.findIndex((line) => isSectionHeading(line, stopPattern));
    const body = (stop < 0 ? remaining : remaining.slice(0, stop)).join("\n").trim();
    if (body) return body.slice(0, MAX_DESCRIPTION_LENGTH);
  }

  return undefined;
}

function splitSkillSegment(segment: string): string[] {
  const parts = segment
    .split(/[,;|•]|\s{2,}|\t+/)
    .map((part) => part.trim())
    .filter(Boolean);

  return parts.flatMap((part) => {
    const words = part.split(/\s+/);
    if (words.length < 4) return [part];
    return part
      .split(/(?<=[\p{Ll}\d\)])\s+(?=[\p{Lu}][\p{Ll}])/u)
      .map((entry) => entry.trim())
      .filter(Boolean);
  });
}

function cleanSkill(value: string): string | undefined {
  const skill = value
    .replace(/^[-•*–—]\s*/, "")
    .replace(/\s*\([^)]*\)\s*$/, "")
    .replace(/^(?:including|such\s+as)\s*[:\-]?\s*/iu, "")
    .replace(/[.,;:]+$/, "")
    .replace(/\s+/g, " ")
    .trim();

  if (skill.length < 2 || skill.length > 60) return undefined;
  if (EMAIL_PATTERN.test(skill) || /https?:\/\//i.test(skill)) return undefined;
  if (/^\d+$/.test(skill)) return undefined;
  if (NAME_STOP_WORDS.has(compareValue(skill))) return undefined;
  if (skill.split(/\s+/).length > 8) return undefined;

  return skill;
}

function extractSkills(
  text: string,
  lines: string[],
  knownOptions: string[],
  fallbackText = ""
): string[] {
  const collected: string[] = [];

  for (const line of lines) {
    const labeled = line.trim().match(SKILLS_LABEL_PATTERN);
    if (!labeled) continue;
    collected.push(...splitSkillSegment(labeled[1]));
  }

  const section = extractSection(lines, SKILLS_HEADING_PATTERN);
  if (section) {
    for (const line of section.split("\n")) {
      collected.push(...splitSkillSegment(line));
    }
  }

  const normalizedCollected = normalizeKeywords(
    collected
      .map(cleanSkill)
      .filter((skill): skill is string => Boolean(skill))
  );
  const explicit = normalizeKeywords([...normalizedCollected, ...knownOptions]);

  if (explicit.length > 0) return explicit.slice(0, MAX_SKILLS);

  return extractKeywordsFromFreeText(fallbackText || text, knownOptions);
}

function extractDescription(lines: string[]): string | undefined {
  const summary = extractSection(lines, SUMMARY_HEADING_PATTERN);
  if (summary) return summary.slice(0, MAX_DESCRIPTION_LENGTH);

  const firstHeading = lines.findIndex((line) =>
    isSectionHeading(line, OTHER_SECTION_HEADING_PATTERN)
  );
  const preamble = lines
    .slice(0, firstHeading < 0 ? Math.min(lines.length, 30) : firstHeading)
    .filter(
      (line) =>
        line.length >= 40 &&
        !CONTACT_LINE_PATTERN.test(line) &&
        !NAME_LABEL_PATTERN.test(line.trim()) &&
        !EMAIL_PATTERN.test(line) &&
        !/^(?:Сервіс пошуку роботи|(?:Резюме|Resume)\s+від\s)/iu.test(line.trim())
    )
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();

  return preamble ? preamble.slice(0, MAX_DESCRIPTION_LENGTH) : undefined;
}

/**
 * Extracts candidate form values from CV text using only local, deterministic
 * rules. Select values always come from the supplied field definitions; free
 * text skills are kept as keywords without inventing select options.
 */
export function extractCandidateFieldsFromText(
  text: string,
  fields: CandidateFieldDefinition[],
  base?: string,
  recruiter?: string
): CvExtractionResult {
  const values: CandidateFieldFormValues = {};
  const matched: string[] = [];

  const setValue = (key: string, value: string | number | string[] | undefined): void => {
    if (value === undefined || value === "" || (Array.isArray(value) && value.length === 0)) {
      return;
    }
    values[key] = value;
    if (!matched.includes(key)) matched.push(key);
  };

  const cityOptions = getOptions(fields, "city");
  const positionOptions = getOptions(fields, "position");
  const skillOptions = getOptions(fields, "skills");
  const selectOptions = {
    cities: cityOptions,
    positions: positionOptions,
    skills: skillOptions,
  };
  const lines = text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  setValue("base", base);
  setValue("recruiter", recruiter);
  setValue("email", extractEmail(text));
  setValue("phone", extractPhone(text));
  setValue("taxNumber", extractTaxNumber(text));

  const extractedName = extractFullName(text, selectOptions);
  if (extractedName) {
    for (const [key, value] of Object.entries(buildNameValues(extractedName))) {
      setValue(key, value);
    }
  }

  const extractedAge = extractAge(text);
  setValue("age", extractedAge.age);
  setValue("birthDate", extractedAge.birthDate);

  const city = findOption(text, cityOptions, /^(?:city|місто|м\.|location)(?![\p{L}])/iu);
  const position = findOption(
    text,
    positionOptions,
    /^(?:position|посада|role|specialization)(?![\p{L}])/iu
  );
  const knownSkills = skillOptions.filter((option) => containsExactOption(text, option));
  const experience = extractSection(lines, EXPERIENCE_HEADING_PATTERN);
  const notes = extractDescription(lines);
  const keywords = extractSkills(
    text,
    lines,
    knownSkills,
    [experience, notes, position].filter(Boolean).join("\n")
  );

  setValue("city", city);
  setValue("position", position);
  setValue("skills", knownSkills.length > 0 ? knownSkills : undefined);
  setValue("keywords", keywords);
  setValue("experience", experience);
  setValue("notes", notes);

  const requiredKeys = fields
    .filter((field) => field.required && field.enabled && field.visible)
    .map((field) => field.key)
    .filter((key) => !NON_FORM_REQUIRED_KEYS.has(key));
  const unmatched = Array.from(new Set(requiredKeys)).filter((key) => !matched.includes(key));

  return { values, matched, unmatched };
}
