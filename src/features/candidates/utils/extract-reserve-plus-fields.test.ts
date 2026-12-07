import { describe, expect, it } from "vitest";

import {
  buildReservePlusExtractionResult,
  extractReservePlusFieldsFromText,
} from "@/features/candidates/utils/extract-reserve-plus-fields";

const SAMPLE_TEXT = `Військово-обліковий документ
Сформовано: 23.11.2026, 10:30
РНОКПП
3649202636
Категорія обліку
Військовозобов'язаний
ТЦК та СП
Личаківсько-Залізничний об'єднаний районний у місті Львові територіальний центр
Телефон
380935597069
Email
GOOGLOV40@GMAIL.COM
`;

describe("extractReservePlusFieldsFromText", () => {
  it("extracts tax number, military category, phone and email from an eVOD document", () => {
    expect(extractReservePlusFieldsFromText(SAMPLE_TEXT)).toEqual({
      taxNumber: "3649202636",
      militaryCategory: "Військовозобов'язаний",
      phone: "380935597069",
      email: "googlov40@gmail.com",
    });
  });

  it("reads inline labelled values and ignores empty categories", () => {
    expect(
      extractReservePlusFieldsFromText(
        "РНОКПП: 1234567890\nКатегорія обліку: —\nТелефон: +380 (67) 123-45-67\nEmail: Test@Example.com"
      )
    ).toEqual({
      taxNumber: "1234567890",
      phone: "380671234567",
      email: "test@example.com",
    });
  });

  it("reads values concatenated with labels when the PDF has no separators", () => {
    expect(
      extractReservePlusFieldsFromText(
        "РНОКПП3649202636\nКатегорія облікуВійськовозобов'язаний\nТелефон380935597069\nEmailGOOGLOV40@GMAIL.COM"
      )
    ).toEqual({
      taxNumber: "3649202636",
      militaryCategory: "Військовозобов'язаний",
      phone: "380935597069",
      email: "googlov40@gmail.com",
    });
  });

  it("joins multi-line military categories split by the PDF text layer", () => {
    expect(
      extractReservePlusFieldsFromText(
        "РНОКПП\n3616709318\nКатегорія обліку\nНе\nвійськовозобов'язаний\nПідстава зняття\\виключення\nнепридатні\nТелефон\n380678679242\nEmail\nbodyahuz@gmail.com"
      )
    ).toEqual({
      taxNumber: "3616709318",
      militaryCategory: "Не військовозобов'язаний",
      phone: "380678679242",
      email: "bodyahuz@gmail.com",
    });
  });

  it("falls back to the document header when the category label layout is lost", () => {
    expect(
      extractReservePlusFieldsFromText("Військовозобов ʼ язаний\nРНОКПП 3616709318")
    ).toEqual({
      taxNumber: "3616709318",
      militaryCategory: "Військовозобов'язаний",
    });
  });

  it("stops values at the next label when the text layer has one line", () => {
    expect(
      extractReservePlusFieldsFromText(
        "РНОКПП3649202636 Категорія облікуВійськовозобов'язаний Телефон380935597069 EmailGOOGLOV40@GMAIL.COM"
      )
    ).toEqual({
      taxNumber: "3649202636",
      militaryCategory: "Військовозобов'язаний",
      phone: "380935597069",
      email: "googlov40@gmail.com",
    });
  });

  it("reads multi-word labels split across text runs", () => {
    expect(
      extractReservePlusFieldsFromText(
        "Категорія\nобліку\nВійськовозобов'язаний\nТелефон\n380935597069"
      )
    ).toEqual({
      militaryCategory: "Військовозобов'язаний",
      phone: "380935597069",
    });
  });

  it("does not treat the next label as a missing value", () => {
    expect(
      extractReservePlusFieldsFromText(
        "РНОКПП\nКатегорія обліку\nТелефон\nEmail"
      )
    ).toEqual({});
  });

  it("ignores values that do not match the expected formats", () => {
    expect(
      extractReservePlusFieldsFromText("РНОКПП\n123\nТелефон\nabc\nEmail\nnot-an-email")
    ).toEqual({});
  });

  it("keeps email addresses whose local part contains a label word", () => {
    expect(
      extractReservePlusFieldsFromText("Email\nemailer@gmail.com")
    ).toEqual({ email: "emailer@gmail.com" });
  });

  it("builds an extraction result with only the matched values", () => {
    const result = buildReservePlusExtractionResult({
      taxNumber: "3649202636",
      phone: "380935597069",
      email: "googlov40@gmail.com",
    });

    expect(result.values).toEqual({
      taxNumber: "3649202636",
      phone: "380935597069",
      email: "googlov40@gmail.com",
    });
    expect(result.matched).toEqual(["taxNumber", "phone", "email"]);
    expect(result.unmatched).toEqual([]);
  });
});
