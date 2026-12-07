import { describe, expect, it } from "vitest";

import { getSafeAvatarDataUrl, getSafeAvatarUrl } from "./avatar-url";

describe("getSafeAvatarUrl", () => {
  it("normalizes valid http(s) URLs", () => {
    expect(getSafeAvatarUrl(" https://media.example.com/photo.jpg ")).toBe(
      "https://media.example.com/photo.jpg"
    );
    expect(getSafeAvatarUrl("http://example.com/uploads/avatar.png")).toBe(
      "http://example.com/uploads/avatar.png"
    );
  });

  it("rejects unsafe, malformed and oversized values", () => {
    expect(getSafeAvatarUrl("javascript:alert(1)")).toBeNull();
    expect(getSafeAvatarUrl("data:image/png;base64,AAAA")).toBeNull();
    expect(getSafeAvatarUrl("/relative/photo.jpg")).toBeNull();
    expect(getSafeAvatarUrl("not-a-url")).toBeNull();
    expect(getSafeAvatarUrl(null)).toBeNull();
    expect(getSafeAvatarUrl(undefined)).toBeNull();
    expect(getSafeAvatarUrl(`https://example.com/${"a".repeat(2100)}`)).toBeNull();
  });
});

describe("getSafeAvatarDataUrl", () => {
  it("keeps bounded image data URLs", () => {
    expect(getSafeAvatarDataUrl("data:image/png;base64,AQID")).toBe(
      "data:image/png;base64,AQID"
    );
    expect(getSafeAvatarDataUrl(" data:image/jpeg;base64,/9j/4AAQSkZJRg== ")).toBe(
      "data:image/jpeg;base64,/9j/4AAQSkZJRg=="
    );
  });

  it("rejects non-images, scripts and oversized payloads", () => {
    expect(getSafeAvatarDataUrl("data:text/html;base64,PHNjcmlwdD4=")).toBeNull();
    expect(getSafeAvatarDataUrl("data:image/svg+xml;base64,PHN2Zz4=")).toBeNull();
    expect(getSafeAvatarDataUrl("javascript:alert(1)")).toBeNull();
    expect(getSafeAvatarDataUrl(`data:image/png;base64,${"A".repeat(3_000_000)}`)).toBeNull();
  });
});
