/**
 * Latin -> Ukrainian transliteration for candidate names.
 *
 * This is the deterministic inverse of the KMU No. 55 table implemented in
 * `ukrainian-latin.ts`, extended with a small dictionary of common Ukrainian
 * given names and their widespread English spellings. It intentionally avoids
 * external services and never guesses missing information.
 */

const NAME_DICTIONARY: Readonly<Record<string, string>> = {
  oleksandr: "Олександр",
  oleksander: "Олександр",
  alexander: "Олександр",
  alex: "Олександр",
  andrii: "Андрій",
  andriy: "Андрій",
  andrew: "Андрій",
  anna: "Анна",
  bohdan: "Богдан",
  dmytro: "Дмитро",
  dmitro: "Дмитро",
  ihor: "Ігор",
  iryna: "Ірина",
  irina: "Ірина",
  ivan: "Іван",
  julia: "Юлія",
  mariia: "Марія",
  maria: "Марія",
  mary: "Марія",
  maksym: "Максим",
  maxim: "Максим",
  mykola: "Микола",
  nazar: "Назар",
  olena: "Олена",
  helena: "Олена",
  roman: "Роман",
  serhii: "Сергій",
  serhiy: "Сергій",
  sergey: "Сергій",
  taras: "Тарас",
  vitalii: "Віталій",
  vitaliy: "Віталій",
  vladyslav: "Владислав",
  yuliia: "Юлія",
  yurii: "Юрій",
  yuriy: "Юрій",
};

const WORD_START_MAP: ReadonlyArray<readonly [string, string]> = [
  ["shch", "щ"],
  ["ye", "є"],
  ["yi", "ї"],
  ["yu", "ю"],
  ["ya", "я"],
];

const MULTI_LETTER_MAP: ReadonlyArray<readonly [string, string]> = [
  ["zgh", "зг"],
  ["shch", "щ"],
  ["kh", "х"],
  ["sh", "ш"],
  ["ch", "ч"],
  ["zh", "ж"],
  ["ts", "ц"],
  ["ia", "я"],
  ["iu", "ю"],
  ["ie", "є"],
  ["ii", "ій"],
  ["yi", "ий"],
];

const SUFFIX_MAP: ReadonlyArray<readonly [string, string]> = [
  ["tskyi", "цький"],
  ["tkyi", "цький"],
  ["skyi", "ський"],
  ["skiy", "ський"],
  ["skii", "ський"],
  ["skyy", "ський"],
];

const SINGLE_LETTER_MAP: Readonly<Record<string, string>> = {
  a: "а",
  b: "б",
  c: "к",
  d: "д",
  e: "е",
  f: "ф",
  g: "г",
  h: "г",
  i: "і",
  j: "дж",
  k: "к",
  l: "л",
  m: "м",
  n: "н",
  o: "о",
  p: "п",
  q: "к",
  r: "р",
  s: "с",
  t: "т",
  u: "у",
  v: "в",
  w: "в",
  x: "кс",
  y: "и",
  z: "з",
};

function applyCase(replacement: string, source: string, atWordStart: boolean): string {
  if (!replacement) return "";

  const isUppercase = source === source.toLocaleUpperCase() && source !== source.toLocaleLowerCase();
  if (atWordStart || isUppercase) {
    return replacement.charAt(0).toLocaleUpperCase() + replacement.slice(1);
  }

  return replacement;
}

function transliterateWord(word: string): string {
  const lowerWord = word.toLocaleLowerCase();
  const dictionaryEntry = NAME_DICTIONARY[lowerWord];
  if (dictionaryEntry) {
    const isUppercase = word === word.toLocaleUpperCase() && word !== word.toLocaleLowerCase();
    return isUppercase ? dictionaryEntry.toLocaleUpperCase() : dictionaryEntry;
  }

  const suffix = SUFFIX_MAP.find(([latin]) => lowerWord.endsWith(latin));
  if (suffix) {
    const [latin, cyrillic] = suffix;
    const prefix = word.slice(0, word.length - latin.length);
    const isUppercase = word === word.toLocaleUpperCase() && word !== word.toLocaleLowerCase();
    return `${transliterateWord(prefix)}${isUppercase ? cyrillic.toLocaleUpperCase() : cyrillic}`;
  }

  let result = "";
  let index = 0;

  while (index < word.length) {
    const lower = word.slice(index).toLocaleLowerCase();
    const atWordStart = index === 0;
    const matchedPair = (atWordStart ? WORD_START_MAP : undefined)?.find(([latin]) =>
      lower.startsWith(latin)
    ) ?? MULTI_LETTER_MAP.find(([latin]) => lower.startsWith(latin));

    if (matchedPair) {
      const [latin, cyrillic] = matchedPair;
      const source = word.slice(index, index + latin.length);
      result += applyCase(cyrillic, source, atWordStart);
      index += latin.length;
      continue;
    }

    const char = word[index] ?? "";
    const replacement = SINGLE_LETTER_MAP[char.toLocaleLowerCase()] ?? "";
    result += applyCase(replacement, char, atWordStart);
    index += 1;
  }

  return result;
}

export function transliterateLatinToUkrainian(value: string): string {
  return value
    .trim()
    .replace(/\s+/g, " ")
    .split(/([^\p{L}\p{N}’'-]+)/u)
    .map((part) =>
      /^[\p{Script=Latin}]+$/u.test(part) ? transliterateWord(part) : part
    )
    .join("")
    .trim();
}

export function detectNameScript(value: string): "cyrillic" | "latin" | "unknown" {
  const hasCyrillic = /[\p{Script=Cyrillic}]/u.test(value);
  const hasLatin = /[\p{Script=Latin}]/u.test(value);

  if (hasCyrillic) return "cyrillic";
  if (hasLatin) return "latin";
  return "unknown";
}
