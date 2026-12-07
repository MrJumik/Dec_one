/**
 * Ukrainian Cyrillic -> Latin transliteration.
 *
 * Implements the Ukrainian Cabinet of Ministers Resolution No. 55 table:
 * https://zakon.rada.gov.ua/laws/show/55-2010-%D0%BF
 */
const SIMPLE_LETTERS: Record<string, string> = {
  а: "a",
  б: "b",
  в: "v",
  г: "h",
  ґ: "g",
  д: "d",
  е: "e",
  ж: "zh",
  з: "z",
  и: "y",
  і: "i",
  к: "k",
  л: "l",
  м: "m",
  н: "n",
  о: "o",
  п: "p",
  р: "r",
  с: "s",
  т: "t",
  у: "u",
  ф: "f",
  х: "kh",
  ц: "ts",
  ч: "ch",
  ш: "sh",
  щ: "shch",
};

const IGNORED_LETTERS = new Set(["ь", "'", "’", "`"]);
const WORD_START_LETTERS: Record<string, string> = {
  є: "ye",
  ї: "yi",
  й: "y",
  ю: "yu",
  я: "ya",
};
const INLINE_LETTERS: Record<string, string> = {
  є: "ie",
  ї: "i",
  // Resolution No. 55 uses `y` only at the start of a word; elsewhere `й`
  // becomes `i`, which also produces the required `ій` -> `ii`.
  й: "i",
  ю: "iu",
  я: "ia",
};

function isCyrillicLetter(value: string): boolean {
  return /[\u0400-\u04FF]/.test(value);
}

function applyCase(replacement: string, source: string, atWordStart: boolean): string {
  if (!replacement) return "";
  const isUppercase =
    source === source.toLocaleUpperCase() && source !== source.toLocaleLowerCase();

  if (atWordStart || isUppercase) {
    return replacement.charAt(0).toLocaleUpperCase() + replacement.slice(1).toLocaleLowerCase();
  }

  return replacement;
}

export function transliterateUkrainianToLatin(value: string): string {
  const normalized = value.trim().replace(/\s+/g, " ");
  let result = "";
  let previousWasLetter = false;

  for (let index = 0; index < normalized.length; index += 1) {
    const char = normalized[index] ?? "";
    const lower = char.toLocaleLowerCase();

    if (IGNORED_LETTERS.has(lower)) {
      continue;
    }

    if (lower === " " || lower === "-") {
      result += char;
      previousWasLetter = false;
      continue;
    }

    if (!isCyrillicLetter(char)) {
      result += char;
      previousWasLetter = /[\p{L}\p{N}]/u.test(char);
      continue;
    }

    const atWordStart = !previousWasLetter;
    const nextLower = (normalized[index + 1] ?? "").toLocaleLowerCase();

    // Resolution No. 55 keeps the g in "зг" to avoid collision with "ж" -> zh.
    if (lower === "з" && nextLower === "г") {
      result += applyCase("zgh", char, atWordStart);
      index += 1;
      previousWasLetter = true;
      continue;
    }

    const replacement =
      WORD_START_LETTERS[lower] !== undefined && !previousWasLetter
        ? WORD_START_LETTERS[lower]
        : (INLINE_LETTERS[lower] ?? SIMPLE_LETTERS[lower] ?? "");

    result += applyCase(replacement, char, atWordStart);
    previousWasLetter = true;
  }

  return result.trim();
}
