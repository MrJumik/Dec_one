import { describe, expect, it } from "vitest";

import { detectNameScript, transliterateLatinToUkrainian } from "./latin-ukrainian";
import { transliterateUkrainianToLatin } from "./ukrainian-latin";

describe("transliterateUkrainianToLatin", () => {
  it("uses the official KMU No. 55 letter table", () => {
    expect(transliterateUkrainianToLatin("Коваленко Олександр Сергійович")).toBe(
      "Kovalenko Oleksandr Serhiiovych"
    );
  });

  it("handles special letters and the зг rule", () => {
    expect(transliterateUkrainianToLatin("Ґалаган Хімченко Ціпан Чуприненко")).toBe(
      "Galahan Khimchenko Tsipan Chuprynenko"
    );
    expect(transliterateUkrainianToLatin("Шевченко Щербина Жук")).toBe(
      "Shevchenko Shcherbyna Zhuk"
    );
    expect(transliterateUkrainianToLatin("Згорани Розгін")).toBe("Zghorany Rozghin");
  });

  it("uses the initial-word forms for є, ї, й, ю and я", () => {
    expect(transliterateUkrainianToLatin("Євген Їжак Юрій Яременко")).toBe(
      "Yevhen Yizhak Yurii Yaremenko"
    );
    expect(transliterateUkrainianToLatin("Олексій Сергійович")).toBe(
      "Oleksii Serhiiovych"
    );
  });

  it("omits the soft sign and apostrophe", () => {
    // The apostrophe is omitted and does not make `є` word-initial.
    expect(transliterateUkrainianToLatin("П’єса Наталія")).toBe("Piesa Nataliia");
  });

  it("keeps existing Latin text and collapses whitespace", () => {
    expect(transliterateUkrainianToLatin("  John   Smith  ")).toBe("John Smith");
  });
});

describe("transliterateLatinToUkrainian", () => {
  it("reverses KMU No. 55 spellings", () => {
    expect(transliterateLatinToUkrainian("Kovalenko Oleksandr Serhiiovych")).toBe(
      "Коваленко Олександр Сергійович"
    );
    expect(transliterateLatinToUkrainian("Shevchenko Taras")).toBe("Шевченко Тарас");
    expect(transliterateLatinToUkrainian("Zghurskyi")).toBe("Згурський");
  });

  it("uses common English spellings of Ukrainian given names", () => {
    expect(transliterateLatinToUkrainian("Alexander Kovalenko")).toBe(
      "Олександр Коваленко"
    );
    expect(transliterateLatinToUkrainian("Iryna Bondar")).toBe("Ірина Бондар");
  });

  it("detects the input script", () => {
    expect(detectNameScript("Олександр")).toBe("cyrillic");
    expect(detectNameScript("Oleksandr")).toBe("latin");
    expect(detectNameScript("123")).toBe("unknown");
  });
});
