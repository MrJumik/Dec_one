import { describe, expect, it } from "vitest";

import type {
  CandidateFieldDefinition,
  CandidateFieldType,
} from "@/features/candidate-fields/types/candidate-fields.types";
import { extractCandidateFieldsFromText } from "@/features/candidates/utils/extract-cv-fields";

function field(
  key: string,
  type: CandidateFieldType,
  required: boolean,
  options?: string[]
): CandidateFieldDefinition {
  return {
    id: `field-${key}`,
    name: key,
    key,
    type,
    required,
    visible: true,
    enabled: true,
    searchable: false,
    filterable: false,
    section: "personal",
    roleVisibility: [],
    order: 0,
    options,
  };
}

const fields: CandidateFieldDefinition[] = [
  field("base", "select", true, ["base-1"]),
  field("fullName", "text", true),
  field("age", "number", true),
  field("phone", "phone", true),
  field("email", "email", false),
  field("city", "select", true, ["Kyiv", "Lviv"]),
  field("position", "select", true, ["Senior Frontend Developer", "Product Manager"]),
  field("recruiter", "select", true, ["Alex Morgan"]),
  field("skills", "multi_select", false, ["React", "TypeScript", "Python"]),
  field("keywords", "tags", false),
  field("experience", "textarea", false),
  field("notes", "textarea", false),
];

describe("extractCandidateFieldsFromText", () => {
  it("extracts Ukrainian CV fields and injects base/recruiter", () => {
    const text = [
      "Резюме",
      "ПІБ: Коваленко Олександр Сергійович",
      "Вік: 29",
      "Місто: Kyiv",
      "Телефон: (067) 123-45-67",
      "Email: olexandr.kovalenko@example.com",
      "Посада: Senior Frontend Developer",
      "Навички: React, TypeScript, Go",
      "",
      "Досвід",
      "5 років розробки фронтенду.",
      "Використовував React та TypeScript.",
      "",
      "Освіта",
      "Київський університет",
    ].join("\n");

    const result = extractCandidateFieldsFromText(text, fields, "base-1", "Alex Morgan");

    expect(result.values).toMatchObject({
      base: "base-1",
      recruiter: "Alex Morgan",
      fullName: "Олександр Коваленко Сергійович",
      firstName: "Олександр",
      lastName: "Коваленко",
      patronymic: "Сергійович",
      fullNameEnSource: "auto",
      age: 29,
      phone: "380671234567",
      email: "olexandr.kovalenko@example.com",
      city: "Kyiv",
      position: "Senior Frontend Developer",
      skills: ["React", "TypeScript"],
      keywords: ["React", "TypeScript", "Go"],
    });
    expect(result.values.fullNameEn).toBeTruthy();
    expect(result.values.experience).toContain("5 років розробки фронтенду");
    expect(result.values.experience).not.toContain("Київський університет");
    expect(result.unmatched).toEqual([]);
  });

  it("extracts English CV fields and canonicalizes phone numbers", () => {
    const text = [
      "Resume",
      "John Doe",
      "Email: john.doe@example.com",
      "Phone: +380 50 123 45 67",
      "Location: Lviv",
      "Role: Product Manager",
      "Skills: React, Python",
      "Experience",
      "Led roadmap for a B2B SaaS product.",
      "Education",
      "MBA",
    ].join("\n");

    const result = extractCandidateFieldsFromText(text, fields, "base-1", "Alex Morgan");

    expect(result.values.fullName).toBe("John Doe");
    expect(result.values.firstName).toBe("John");
    expect(result.values.lastName).toBe("Doe");
    expect(result.values.fullNameEn).toBe("John Doe");
    expect(result.values.phone).toBe("380501234567");
    expect(result.values.city).toBe("Lviv");
    expect(result.values.position).toBe("Product Manager");
    expect(result.values.skills).toEqual(["React", "Python"]);
    expect(result.values.experience).toContain("Led roadmap");
  });

  it("normalizes manually formatted Ukrainian phone numbers", () => {
    const withCountryCode = extractCandidateFieldsFromText(
      "Tel: +38 (067) 123-45-67",
      fields
    );
    const withoutCountryCode = extractCandidateFieldsFromText("моб. 0501234567", fields);

    expect(withCountryCode.values.phone).toBe("380671234567");
    expect(withoutCountryCode.values.phone).toBe("380501234567");
  });

  it("never invents select values that are absent from field definitions", () => {
    const text = [
      "Resume",
      "Jane Roe",
      "Email: jane@example.com",
      "Tel: +380671234567",
      "City: Berlin",
      "Position: Chief Wizard",
      "Skills: Rust, Elixir",
    ].join("\n");

    const result = extractCandidateFieldsFromText(text, fields, "base-1", "Alex Morgan");

    expect(result.values.city).toBeUndefined();
    expect(result.values.position).toBeUndefined();
    expect(result.values.skills).toBeUndefined();
    expect(result.values.keywords).toEqual(["Rust", "Elixir"]);
    expect(result.matched).not.toContain("city");
    expect(result.matched).not.toContain("position");
    expect(result.matched).not.toContain("skills");
    expect(result.unmatched).toContain("city");
    expect(result.unmatched).toContain("position");
  });

  it("extracts the name from a Work.ua header and keeps arbitrary skills as keywords", () => {
    const text = [
      "Сервіс пошуку роботи №1 в Україні",
      "Резюме від 16 вересня 2026 на вакансію «Process Engineer» Федик Юрій Володимирович",
      "Головний технолог",
      "Вік: 32 роки",
      "Телефон: 063 413-44-92",
      "Ел. пошта: yuriifeduk@gmail.com",
      "Досвід 6 років, Користувач 1С, Вища освіта",
      "Досвід роботи",
      "Інженер-технолог",
      "Нормування витрат матеріалу",
      "Освіта",
      "Знання і навички",
      "MS Office, AutoCAD, 1С, Autodesk Inventor",
    ].join("\n");

    const result = extractCandidateFieldsFromText(text, fields, "base-1", "Alex Morgan");

    expect(result.values).toMatchObject({
      fullName: "Юрій Федик Володимирович",
      firstName: "Юрій",
      lastName: "Федик",
      patronymic: "Володимирович",
      age: 32,
      phone: "380634134492",
      email: "yuriifeduk@gmail.com",
    });
    expect(result.values.keywords).toEqual(
      expect.arrayContaining(["MS Office", "AutoCAD", "1С", "Autodesk Inventor"])
    );
    expect(result.values.notes).toContain("Досвід 6 років");
    expect(result.values.notes).not.toContain("Резюме від");
    expect(result.values.experience).toContain("Нормування витрат матеріалу");
    expect(result.values.experience).not.toContain("Знання і навички");
  });

  it("does not invent an age when the resume omits it", () => {
    const result = extractCandidateFieldsFromText(
      ["Resume", "Jane Doe", "Email: jane@example.com", "Skills: Rust"].join("\n"),
      fields,
      "base-1"
    );

    expect(result.values.age).toBeUndefined();
    expect(result.values.birthDate).toBeUndefined();
    expect(result.values.keywords).toEqual(["Rust"]);
  });

  it("does not treat prose beginning with 'skills' as a skills section", () => {
    const text = [
      "Resume",
      "John Doe",
      "PROFESSIONAL SUMMARY",
      "skills with a genuine hands-on technical background.",
      "CORE SKILLS",
      "Playwright, PostgreSQL",
    ].join("\n");

    const result = extractCandidateFieldsFromText(text, fields, "base-1");

    expect(result.values.notes).toBe("skills with a genuine hands-on technical background.");
    expect(result.values.keywords).toEqual(["Playwright", "PostgreSQL"]);
  });

  it("derives keywords from inflected technical terms when the resume has no skills section", () => {
    const text = [
      "Resume",
      "John Doe",
      "Email: john@example.com",
      "Experience",
      "SMD монтаж та налагодження блоків живлення.",
      "Розробка конструкторською документацією.",
      "Робота з мікроконтроллерами фірми Microchip.",
      "Налагодження радіоелектронних пристроїв.",
    ].join("\n");

    const result = extractCandidateFieldsFromText(text, fields, "base-1", "Alex Morgan");

    expect(result.values.keywords).toEqual(
      expect.arrayContaining([
        "SMD",
        "Microchip",
        "мікроконтроллер",
        "блок живлення",
        "конструкторська документація",
        "налагодження",
        "радіоелектронний",
      ])
    );
    expect(result.values.skills).toBeUndefined();
  });
});
