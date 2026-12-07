import { describe, expect, it } from "vitest";

import {
  allowsMultipleDocumentFiles,
  detectReservePlusDocument,
  getDocumentAccept,
  isAcceptedDocumentFile,
  isSafeDocumentUrl,
  normalizeLegacyDocumentType,
} from "@/features/candidates/utils/candidate-document-utils";

function file(name: string, type: string): File {
  return new File([""], name, { type });
}

describe("isSafeDocumentUrl", () => {
  it("allows local candidate-file paths", () => {
    expect(isSafeDocumentUrl("/api/local/candidate-files/cv.pdf")).toBe(true);
  });

  it("rejects protocol-relative and backslash paths", () => {
    expect(isSafeDocumentUrl("//evil.example/cv.pdf")).toBe(false);
    expect(isSafeDocumentUrl("/api/local/candidate-files/..\\secret")).toBe(false);
  });

  it("allows blob and safe data URLs", () => {
    expect(isSafeDocumentUrl("blob:http://localhost:3000/123")).toBe(true);
    expect(isSafeDocumentUrl("data:application/pdf;base64,JVBERi0x")).toBe(true);
  });

  it("rejects executable and HTML data URLs", () => {
    expect(isSafeDocumentUrl("javascript:alert(1)")).toBe(false);
    expect(isSafeDocumentUrl("data:text/html,<script>alert(1)</script>")).toBe(false);
  });
});

describe("candidate document rules", () => {
  it("only allows multiple files for passports", () => {
    expect(allowsMultipleDocumentFiles("passport")).toBe(true);
    expect(allowsMultipleDocumentFiles("tax_number")).toBe(false);
    expect(allowsMultipleDocumentFiles("reserve_plus")).toBe(false);
  });

  it("maps explicit accept lists per document type", () => {
    expect(getDocumentAccept("passport")).toBe(".jpg,.jpeg,.png,.webp,.gif");
    expect(getDocumentAccept("tax_number")).toBe(".jpg,.jpeg,.png,.webp,.gif");
    expect(getDocumentAccept("reserve_plus")).toBe(".pdf");
    expect(getDocumentAccept("cv")).toBe(".pdf,.docx,.txt");
  });

  it("accepts images for passport and tax number, but only a PDF for Reserve+", () => {
    expect(isAcceptedDocumentFile(file("photo.jpg", "image/jpeg"), "passport")).toBe(true);
    expect(isAcceptedDocumentFile(file("scan.pdf", "application/pdf"), "passport")).toBe(false);
    expect(isAcceptedDocumentFile(file("ipn.png", "image/png"), "tax_number")).toBe(true);
    expect(isAcceptedDocumentFile(file("ipn.pdf", "application/pdf"), "tax_number")).toBe(false);
    expect(isAcceptedDocumentFile(file("eVOD.pdf", "application/pdf"), "reserve_plus")).toBe(true);
    expect(isAcceptedDocumentFile(file("reserve.jpg", "image/jpeg"), "reserve_plus")).toBe(false);
  });

  it("detects eVOD Reserve+ PDFs by file name", () => {
    expect(detectReservePlusDocument(file("eVOD_2026_11_23.pdf", "application/pdf"))).toBe(true);
    expect(detectReservePlusDocument(file("reserve.pdf", "application/pdf"))).toBe(false);
    expect(detectReservePlusDocument(file("eVOD_2026_11_23.jpg", "image/jpeg"))).toBe(false);
  });

  it("normalizes legacy document type values", () => {
    expect(normalizeLegacyDocumentType("id")).toBe("passport");
    expect(normalizeLegacyDocumentType("id_card")).toBe("passport");
    expect(normalizeLegacyDocumentType("tax")).toBe("tax_number");
    expect(normalizeLegacyDocumentType("reserve")).toBe("reserve_plus");
    expect(normalizeLegacyDocumentType("passport")).toBe("passport");
  });
});
