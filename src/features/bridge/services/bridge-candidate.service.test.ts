import { describe, expect, it } from "vitest";

import { buildBridgeCandidate } from "./bridge-candidate.service";

const baseInput = {
  fullName: "Roman Chmykh",
  base: "dec_1",
  stage: "created" as const,
  position: "Senior Unreal Engine C++ Developer",
  recruiter: "Admin",
  actorId: "admin-1",
  actorName: "Admin",
};

describe("buildBridgeCandidate", () => {
  it("keeps the source profile URL when no phone is provided", () => {
    const candidate = buildBridgeCandidate({
      ...baseInput,
      profileUrl: " https://www.linkedin.com/in/roman-chmykh/ ",
      source: "linkedin",
    });

    expect(candidate.phone).toBe("");
    expect(candidate.profileUrl).toBe("https://www.linkedin.com/in/roman-chmykh/");
    expect(candidate.source).toBe("linkedin");
    expect(candidate.sourceId).toBe("linkedin");
    expect(candidate.createdFrom).toBe("bridge_api");
  });

  it("still maps a phone when the payload has one", () => {
    const candidate = buildBridgeCandidate({
      ...baseInput,
      phone: " +380991234567 ",
    });

    expect(candidate.phone).toBe("+380991234567");
    expect(candidate.profileUrl).toBeUndefined();
  });

  it("keeps a safe source photo as the candidate avatar", () => {
    const candidate = buildBridgeCandidate({
      ...baseInput,
      profileUrl: "https://www.linkedin.com/in/roman-chmykh/",
      avatarUrl: " https://media.example.com/profile-photo.jpg ",
    });

    expect(candidate.avatarUrl).toBe("https://media.example.com/profile-photo.jpg");
  });

  it("drops an unsafe avatar URL", () => {
    const candidate = buildBridgeCandidate({
      ...baseInput,
      profileUrl: "https://www.linkedin.com/in/roman-chmykh/",
      avatarUrl: "javascript:alert(1)",
    });

    expect(candidate.avatarUrl).toBeUndefined();
  });

  it("derives keywords from the vacancy title when the bridge payload omits them", () => {
    const candidate = buildBridgeCandidate({
      ...baseInput,
      position: "SMD Service Engineer",
      notes: "Imported from DEC ONE Bridge (LinkedIn).",
    });

    expect(candidate.keywords).toEqual(expect.arrayContaining(["SMD"]));
    expect(candidate.fieldValues?.keywords).toEqual(candidate.keywords);
  });

  it("derives keywords from an electronics vacancy title", () => {
    const candidate = buildBridgeCandidate({
      ...baseInput,
      position: "Electronics Diagnostic Engineer",
    });

    expect(candidate.keywords).toEqual(expect.arrayContaining(["Electronics", "Diagnostic"]));
  });

  it("merges explicit bridge keywords with terms derived from experience", () => {
    const candidate = buildBridgeCandidate({
      ...baseInput,
      position: "Electronics Diagnostic Engineer",
      keywords: ["React"],
      experience: "Робота з мікроконтроллерами фірми Microchip.",
    });

    expect(candidate.keywords).toEqual(expect.arrayContaining(["React", "Microchip"]));
  });
});
