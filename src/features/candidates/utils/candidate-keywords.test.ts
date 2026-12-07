import { describe, expect, it } from "vitest";

import { extractKeywordsFromFreeText } from "./candidate-keywords";

describe("extractKeywordsFromFreeText", () => {
  it("matches curated terms across common Ukrainian inflections", () => {
    const keywords = extractKeywordsFromFreeText(
      "Розробка конструкторською документацією та блоків живлення на базі мікроконтроллерів."
    );

    expect(keywords).toEqual(
      expect.arrayContaining([
        "мікроконтроллер",
        "блок живлення",
        "конструкторська документація",
      ])
    );
  });

  it("keeps known field option spelling and ignores generic acronyms", () => {
    const keywords = extractKeywordsFromFreeText(
      "DEC ONE Bridge CV: React та Microchip, URL https://example.com",
      ["React"]
    );

    expect(keywords).toEqual(["React", "Microchip"]);
  });

  it("returns no keywords for empty input", () => {
    expect(extractKeywordsFromFreeText("   ")).toEqual([]);
  });
});
