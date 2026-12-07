import { describe, expect, it } from "vitest";

import {
  composeCandidateFullName,
  normalizeCandidateNamePart,
} from "@/features/candidates/utils/candidate-name-parts";

describe("candidate name capitalization", () => {
  it("capitalizes an all-lowercase name part", () => {
    expect(normalizeCandidateNamePart("лорфцв")).toBe("Лорфцв");
    expect(normalizeCandidateNamePart("oleksandr")).toBe("Oleksandr");
  });

  it("lowercases the rest of an all-uppercase name part", () => {
    expect(normalizeCandidateNamePart("ДОФВДОФІВ")).toBe("Дофвдофів");
    expect(normalizeCandidateNamePart("KOVALENKO")).toBe("Kovalenko");
  });

  it("capitalizes each hyphenated or apostrophized segment", () => {
    expect(normalizeCandidateNamePart("мар'яна-людмила")).toBe("Мар'яна-Людмила");
    expect(normalizeCandidateNamePart("О'КОННОР")).toBe("О'коннор");
  });

  it("keeps deliberate mixed spelling while capitalizing the first letter", () => {
    expect(normalizeCandidateNamePart("McDonald")).toBe("McDonald");
    expect(normalizeCandidateNamePart("мacDonald")).toBe("МacDonald");
  });

  it("composes a normalized full name from create-form parts", () => {
    expect(
      composeCandidateFullName({
        firstName: "олександр",
        lastName: "КОВАЛЕНКО",
        patronymic: "сергійович",
      })
    ).toBe("Олександр Коваленко Сергійович");
  });

  it("normalizes a full name when no parts are supplied", () => {
    expect(composeCandidateFullName({ fullName: "ШЕВЧЕНКО тарас" })).toBe(
      "Шевченко Тарас"
    );
  });
});
