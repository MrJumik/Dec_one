import type { CandidateFieldFormValues } from "@/features/candidate-fields/types/candidate-fields.types";
import { detectNameScript } from "@/lib/transliteration/latin-ukrainian";

export const CANDIDATE_NAME_PART_KEYS = ["firstName", "lastName", "patronymic"] as const;

export type CandidateNameParts = {
  firstName: string;
  lastName: string;
  patronymic?: string;
};

function clean(value: unknown): string {
  return typeof value === "string" ? value.trim() : value == null ? "" : String(value).trim();
}

const LETTER_PATTERN = /\p{L}/u;
const LOWERCASE_PATTERN = /\p{Ll}/u;
const UPPERCASE_PATTERN = /\p{Lu}/u;
// An apostrophe belongs to the same name word (`Мар'яна`); a hyphen starts a new one.
const NAME_SEGMENT_SEPARATOR = /([-–—])/;

function capitalizeNameWord(word: string): string {
  const characters = Array.from(word);
  const firstLetterIndex = characters.findIndex((character) => LETTER_PATTERN.test(character));
  const firstLetter = characters[firstLetterIndex];
  if (!firstLetter) return word;

  const letters = characters.filter((character) => LETTER_PATTERN.test(character));
  const isUniformCase =
    letters.every((character) => LOWERCASE_PATTERN.test(character)) ||
    letters.every((character) => UPPERCASE_PATTERN.test(character));

  const normalized = characters.map((character, index) => {
    if (index < firstLetterIndex || !LETTER_PATTERN.test(character)) return character;
    return isUniformCase ? character.toLowerCase() : character;
  });
  normalized[firstLetterIndex] = firstLetter.toUpperCase();

  return normalized.join("");
}

function capitalizeNameToken(token: string): string {
  return token
    .split(NAME_SEGMENT_SEPARATOR)
    .map((segment) => capitalizeNameWord(segment))
    .join("");
}

/**
 * Ensures every name word starts with an uppercase letter. All-lowercase and
 * all-uppercase input is converted to normal case; deliberately mixed spelling
 * (for example `McDonald`) keeps its inner capital letters. Apostrophes stay
 * inside a word, while each hyphenated part is capitalized separately.
 */
export function normalizeCandidateNamePart(value: string): string {
  return clean(value)
    .split(/\s+/)
    .filter(Boolean)
    .map(capitalizeNameToken)
    .join(" ");
}

/**
 * Splits a parsed resume name into editable parts. Cyrillic resumes traditionally
 * start with the surname, while Latin resumes start with the given name.
 */
export function splitCandidateNameParts(fullName: string): CandidateNameParts {
  const words = fullName.trim().split(/\s+/).filter(Boolean);

  if (words.length === 0) {
    return { firstName: "", lastName: "" };
  }

  if (detectNameScript(fullName) === "cyrillic" && words.length > 1) {
    return {
      lastName: words[0],
      firstName: words[1],
      patronymic: words.length > 2 ? words.slice(2).join(" ") : undefined,
    };
  }

  return {
    firstName: words[0],
    lastName: words.slice(1).join(" "),
  };
}

/** Builds the canonical primary name from split create-form inputs. */
export function composeCandidateFullName(values: CandidateFieldFormValues): string {
  const firstName = normalizeCandidateNamePart(clean(values.firstName));
  const lastName = normalizeCandidateNamePart(clean(values.lastName));
  const patronymic = normalizeCandidateNamePart(clean(values.patronymic));

  if (!firstName && !lastName && !patronymic) {
    return normalizeCandidateNamePart(clean(values.fullName));
  }

  return [firstName, lastName, patronymic].filter(Boolean).join(" ");
}
