import { describe, expect, it } from "vitest";

import { bridgeCandidateSchema } from "./bridge-candidate.schema";

const base = {
  vacancyId: "pos-1",
  fullName: "Roman Chmykh",
};

describe("bridgeCandidateSchema", () => {
  it("accepts a phone-only payload", () => {
    const result = bridgeCandidateSchema.safeParse({ ...base, phone: "+380991234567" });
    expect(result.success).toBe(true);
  });

  it("accepts a profile-only payload without a phone", () => {
    const result = bridgeCandidateSchema.safeParse({
      ...base,
      profileUrl: "https://www.linkedin.com/in/roman-chmykh/",
      source: "linkedin",
    });
    expect(result.success).toBe(true);
  });

  it("rejects a payload with neither phone nor profile URL", () => {
    const result = bridgeCandidateSchema.safeParse(base);
    expect(result.success).toBe(false);
  });

  it("rejects a too-short phone even when a profile URL is present", () => {
    const result = bridgeCandidateSchema.safeParse({
      ...base,
      phone: "123",
      profileUrl: "https://www.linkedin.com/in/roman-chmykh/",
    });
    expect(result.success).toBe(false);
  });

  it("rejects a malformed profile URL", () => {
    const result = bridgeCandidateSchema.safeParse({
      ...base,
      profileUrl: "not-a-url",
    });
    expect(result.success).toBe(false);
  });

  it("accepts an http(s) avatar URL", () => {
    const result = bridgeCandidateSchema.safeParse({
      ...base,
      profileUrl: "https://www.linkedin.com/in/roman-chmykh/",
      avatarUrl: "https://media.example.com/profile-photo.jpg",
    });
    expect(result.success).toBe(true);
  });

  it("rejects an unsafe avatar URL", () => {
    const result = bridgeCandidateSchema.safeParse({
      ...base,
      profileUrl: "https://www.linkedin.com/in/roman-chmykh/",
      avatarUrl: "javascript:alert(1)",
    });
    expect(result.success).toBe(false);
  });

  it("accepts a bounded base64 resume file", () => {
    const result = bridgeCandidateSchema.safeParse({
      ...base,
      profileUrl: "https://www.linkedin.com/in/roman-chmykh/",
      resumeFile: {
        fileName: "roman-cv.txt",
        mimeType: "text/plain",
        dataUrl: "data:text/plain;base64,aGVsbG8=",
      },
    });
    expect(result.success).toBe(true);
  });

  it("rejects a resume file whose data URL type does not match", () => {
    const result = bridgeCandidateSchema.safeParse({
      ...base,
      profileUrl: "https://www.linkedin.com/in/roman-chmykh/",
      resumeFile: {
        fileName: "roman-cv.pdf",
        mimeType: "application/pdf",
        dataUrl: "data:text/plain;base64,aGVsbG8=",
      },
    });
    expect(result.success).toBe(false);
  });

  it("rejects a resume file name containing a path", () => {
    const result = bridgeCandidateSchema.safeParse({
      ...base,
      profileUrl: "https://www.linkedin.com/in/roman-chmykh/",
      resumeFile: {
        fileName: "../../etc/passwd",
        mimeType: "text/plain",
        dataUrl: "data:text/plain;base64,aGVsbG8=",
      },
    });
    expect(result.success).toBe(false);
  });
});
