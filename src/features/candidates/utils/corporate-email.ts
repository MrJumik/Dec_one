import { detectNameScript } from "@/lib/transliteration/latin-ukrainian";
import { transliterateUkrainianToLatin } from "@/lib/transliteration/ukrainian-latin";

export const CORPORATE_EMAIL_DOMAIN = "dec1rnd.com";

function toLatinToken(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return "";

  const latin =
    detectNameScript(trimmed) === "cyrillic"
      ? transliterateUkrainianToLatin(trimmed)
      : trimmed;

  return latin
    .toLocaleLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]/g, "");
}

/**
 * Builds the corporate e-mail following the company example
 * `Роман Малиновський` -> `roman.m@dec1rnd.com` (given name + surname initial).
 *
 * Candidate full names are stored given-name-first, so the first word is the
 * given name and the second one is the surname. Returns an empty string when
 * the name does not contain both parts.
 */
export function buildCorporateEmail(fullName: string): string {
  const words = fullName.trim().split(/\s+/).filter(Boolean);
  if (words.length < 2) {
    return "";
  }

  const given = toLatinToken(words[0]);
  const surname = toLatinToken(words[1]);

  if (!given || !surname) {
    return "";
  }

  return `${given}.${surname.charAt(0)}@${CORPORATE_EMAIL_DOMAIN}`;
}

export function isCorporateEmail(value: string): boolean {
  return value.trim().toLocaleLowerCase().endsWith(`@${CORPORATE_EMAIL_DOMAIN}`);
}
