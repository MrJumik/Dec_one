import { describe, expect, it } from "vitest";

import { getProfileUrlLabel, getSafeProfileUrl } from "./candidate-profile-url";

describe("candidate-profile-url", () => {
  it("normalizes http(s) URLs", () => {
    expect(getSafeProfileUrl(" https://www.linkedin.com/in/roman-chmykh/ ")).toBe(
      "https://www.linkedin.com/in/roman-chmykh/"
    );
  });

  it("rejects unsafe or malformed values", () => {
    expect(getSafeProfileUrl("javascript:alert(1)")).toBeNull();
    expect(getSafeProfileUrl("not-a-url")).toBeNull();
    expect(getSafeProfileUrl(undefined)).toBeNull();
  });

  it("builds a compact label", () => {
    expect(getProfileUrlLabel("https://www.linkedin.com/in/roman-chmykh/")).toBe(
      "linkedin.com/in/roman-chmykh"
    );
  });
});
