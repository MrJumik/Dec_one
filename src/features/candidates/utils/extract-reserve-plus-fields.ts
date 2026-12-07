import type { CvExtractionResult } from "@/features/candidates/types/cv-import.types";
import { canonicalizePhone } from "@/lib/duplicate-detection/normalize-phone";

const TAX_NUMBER_PATTERN = /^\d{10}$/;
const EMAIL_PATTERN = /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i;
const APOSTROPHE = "['`\u2019\u02bc]";

const LABEL_PATTERNS = {
  taxNumber: /рнокпп/iu,
  militaryCategory: /категорія\s+обліку/iu,
  phone: /телефон/iu,
  email: /email/iu,
} as const;

/**
 * Labels that mark the start of the next section. Reserve+ documents render
 * multi-word values on more than one line (for example "Не" followed by
 * "військовозобов'язаний"), so value collection stops as soon as one of these
 * labels appears.
 */
const SECTION_LABEL_PATTERNS: readonly RegExp[] = [
  /^рнокпп/iu,
  /^категорія\s+обліку/iu,
  /^підстава\s+зняття/iu,
  /^тцк\s+та\s+сп/iu,
  /^звання/iu,
  /^номер\s+в\s+реєстрі/iu,
  /^вос(?![\p{L}\d])/iu,
  /^бойове\s+застосування/iu,
  /^тип\s+відстрочки/iu,
  /^відстрочка\s+до/iu,
  /^причина\s+звернення/iu,
  /^дата\s+звернення/iu,
  /^постанова\s+влк/iu,
  /^дата\s+влк/iu,
  /^група\s+інвалідності/iu,
  /^діє\s+до/iu,
  /^причина\s+інвалідності/iu,
  /^адреса\s+проживання/iu,
  /^телефон/iu,
  /^email/iu,
  /^дані\s+уточнено/iu,
  /^дата\s+уточнення/iu,
  /^дата\s+народження/iu,
  /^дійсний\s+до/iu,
  /^сформовано(?![\p{L}\d])/iu,
  /^військово-обліковий\s+документ/iu,
  /^резерв\+/iu,
];

/** Section labels that may be concatenated with a value on the same line. */
const SECTION_PHRASES: readonly string[] = [
  "категорія обліку",
  "військово-обліковий документ",
  "підстава зняття",
  "бойове застосування",
  "номер в реєстрі",
  "тип відстрочки",
  "причина звернення",
  "постанова влк",
  "група інвалідності",
  "причина інвалідності",
  "адреса проживання",
  "дата народження",
  "дата звернення",
  "дата уточнення",
  "дані уточнено",
  "відстрочка до",
  "дійсний до",
  "сформовано",
  "рнокпп",
  "телефон",
  "звання",
  "email",
  "діє до",
  "тцк та сп",
  "дата влк",
].sort((left, right) => right.length - left.length);

const PLACEHOLDER_PATTERN = /^[\s:—–-]+$/;
const LEADING_SEPARATORS = /^[\s:—–-]+/;

const KNOWN_CATEGORY_PATTERN = new RegExp(
  `не\\s+військовозобов\\s*${APOSTROPHE}\\s*язаний|військовозобов\\s*${APOSTROPHE}\\s*язаний|призовник|резервіст`,
  "iu"
);
const STANDALONE_TAX_NUMBER_PATTERN = /(?:^|\D)(\d{10})(?!\d)/u;
const STANDALONE_PHONE_PATTERN = /(?:^|\D)((?:\+?38)?0\d{9})(?!\d)/u;

export interface ReservePlusExtraction {
  taxNumber?: string;
  militaryCategory?: string;
  phone?: string;
  email?: string;
}

interface ReadLabelValueOptions {
  joinWith: string;
  maxLines: number;
  stripLabels?: boolean;
}

function normalizeText(text: string): string {
  return text
    .replace(/\u00a0/g, " ")
    .replace(/\r\n?/g, "\n")
    .replace(/[ \t]+/g, " ")
    .trim();
}

function cleanInlineValue(value: string): string {
  return value.replace(LEADING_SEPARATORS, "").trim();
}

function isSectionLabel(value: string): boolean {
  return SECTION_LABEL_PATTERNS.some((pattern) => pattern.test(value));
}

/**
 * Cuts a value at the first known section label that was concatenated to it
 * when the PDF text layer has no separators ("Військовозобов'язанийТелефон...").
 */
function stripInlineLabels(value: string): string {
  const lower = value.toLowerCase();
  let cut = value.length;

  for (const phrase of SECTION_PHRASES) {
    const index = lower.indexOf(phrase);
    if (index > 0 && index < cut) {
      cut = index;
    }
  }

  return value.slice(0, cut).trim();
}

/**
 * Reads the value that follows a labelled section. Reserve+ PDFs are laid out
 * inconsistently: the value can be on the same line, on the next line, span
 * several lines (multi-word categories) or be concatenated with the label.
 */
function readLabelValue(
  text: string,
  label: RegExp,
  { joinWith, maxLines, stripLabels = true }: ReadLabelValueOptions
): string | undefined {
  const match = label.exec(text);
  if (!match) return undefined;

  const lines = text.slice(match.index + match[0].length).split("\n");
  const collected: string[] = [];

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (!trimmed) continue;

    const cleaned = cleanInlineValue(trimmed);
    if (!cleaned) {
      // Explicit empty marker such as "—" or ":".
      return collected.length > 0 ? collected.join(joinWith) : undefined;
    }

    if (isSectionLabel(cleaned)) {
      break;
    }

    const value = stripLabels ? stripInlineLabels(cleaned) : cleaned;
    if (value) {
      collected.push(value);
    }

    if (collected.length >= maxLines) {
      break;
    }
  }

  return collected.length > 0 ? collected.join(joinWith) : undefined;
}

function normalizeMilitaryCategory(value: string): string {
  return value
    .replace(/[`\u2019\u02bc]/g, "'")
    .replace(/\s*'\s*/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

function parseTaxNumber(value: string | undefined): string | undefined {
  const digits = value?.replace(/\D/g, "") ?? "";
  return TAX_NUMBER_PATTERN.test(digits) ? digits : undefined;
}

function parsePhone(value: string | undefined): string | undefined {
  const canonical = canonicalizePhone(value ?? "");
  return canonical.length >= 9 && canonical.length <= 15 ? canonical : undefined;
}

function parseEmail(value: string | undefined): string | undefined {
  return value?.match(EMAIL_PATTERN)?.[0]?.toLowerCase();
}

function parseMilitaryCategory(value: string | undefined): string | undefined {
  if (!value) return undefined;

  const normalized = normalizeMilitaryCategory(value);
  if (!normalized || PLACEHOLDER_PATTERN.test(normalized) || normalized.length > 80) {
    return undefined;
  }

  return normalized;
}

/**
 * Deterministic extraction of the four candidate fields stored in a Reserve+
 * (eVOD_) PDF. Values are read from the labelled sections, with conservative
 * fallbacks for documents whose text layer loses the label/value layout.
 */
export function extractReservePlusFieldsFromText(text: string): ReservePlusExtraction {
  const normalized = normalizeText(text);

  const taxNumber =
    parseTaxNumber(readLabelValue(normalized, LABEL_PATTERNS.taxNumber, { joinWith: "", maxLines: 2 })) ??
    parseTaxNumber(STANDALONE_TAX_NUMBER_PATTERN.exec(normalized)?.[1]);

  const phone =
    parsePhone(readLabelValue(normalized, LABEL_PATTERNS.phone, { joinWith: "", maxLines: 2 })) ??
    parsePhone(STANDALONE_PHONE_PATTERN.exec(normalized)?.[1]);

  const email =
    parseEmail(
      readLabelValue(normalized, LABEL_PATTERNS.email, {
        joinWith: "",
        maxLines: 1,
        stripLabels: false,
      })
    ) ??
    parseEmail(normalized.match(EMAIL_PATTERN)?.[0]);

  const militaryCategory =
    parseMilitaryCategory(
      readLabelValue(normalized, LABEL_PATTERNS.militaryCategory, { joinWith: " ", maxLines: 4 })
    ) ?? parseMilitaryCategory(normalized.match(KNOWN_CATEGORY_PATTERN)?.[0]);

  return { taxNumber, militaryCategory, phone, email };
}

export function buildReservePlusExtractionResult(
  extraction: ReservePlusExtraction
): CvExtractionResult {
  const values: CvExtractionResult["values"] = {};

  if (extraction.taxNumber) values.taxNumber = extraction.taxNumber;
  if (extraction.militaryCategory) values.militaryCategory = extraction.militaryCategory;
  if (extraction.phone) values.phone = extraction.phone;
  if (extraction.email) values.email = extraction.email;

  const matched = Object.keys(values);
  return { values, matched, unmatched: [] };
}
