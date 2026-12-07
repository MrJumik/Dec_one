import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { persistBridgeResumeFile } from "./bridge-resume.service";

const previousUploadDir = process.env.LOCAL_UPLOAD_DIR;
let uploadDir: string;

const cvText = [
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

describe("persistBridgeResumeFile", () => {
  beforeEach(() => {
    uploadDir = mkdtempSync(path.join(tmpdir(), "dec-one-bridge-resume-"));
    process.env.LOCAL_UPLOAD_DIR = uploadDir;
  });

  afterEach(() => {
    if (previousUploadDir === undefined) delete process.env.LOCAL_UPLOAD_DIR;
    else process.env.LOCAL_UPLOAD_DIR = previousUploadDir;
    rmSync(uploadDir, { recursive: true, force: true });
  });

  it("stores the file and screens its fields", async () => {
    const result = await persistBridgeResumeFile({
      file: {
        fileName: "olexandr-cv.txt",
        mimeType: "text/plain",
        dataUrl: `data:text/plain;base64,${Buffer.from(cvText, "utf8").toString("base64")}`,
      },
      base: "mass",
      recruiter: "Bridge Recruiter",
    });

    expect(result.document).toMatchObject({
      type: "cv",
      label: "CV",
      fileName: "olexandr-cv.txt",
      mimeType: "text/plain",
      uploadedBy: "Bridge Recruiter",
      verificationStatus: "verified",
    });
    expect(result.document.filePath).toMatch(/^\/api\/local\/candidate-files\//);
    expect(result.extraction?.values).toMatchObject({
      age: 29,
      city: "Kyiv",
      email: "olexandr.kovalenko@example.com",
      phone: "380671234567",
    });
    expect(result.extraction?.values.experience).toContain("5 років розробки фронтенду");
  });

  it("rejects an invalid data URL before writing a file", async () => {
    await expect(
      persistBridgeResumeFile({
        file: {
          fileName: "cv.pdf",
          mimeType: "application/pdf",
          dataUrl: "not-a-data-url",
        },
        base: "mass",
        recruiter: "Bridge Recruiter",
      })
    ).rejects.toThrow("Invalid bridge resume data URL.");
  });
});
