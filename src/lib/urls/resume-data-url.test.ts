import { describe, expect, it } from "vitest";

import {
  decodeResumeDataUrl,
  MAX_RESUME_FILE_BYTES,
} from "./resume-data-url";

describe("decodeResumeDataUrl", () => {
  it("decodes a bounded base64 data URL", () => {
    const decoded = decodeResumeDataUrl(
      "data:text/plain;base64,aGVsbG8=",
      "text/plain"
    );
    expect(decoded?.bytes.toString("utf8")).toBe("hello");
    expect(decoded?.mimeType).toBe("text/plain");
  });

  it("rejects a type mismatch", () => {
    expect(
      decodeResumeDataUrl("data:text/plain;base64,aGVsbG8=", "application/pdf")
    ).toBeNull();
  });

  it("rejects an unsafe MIME type", () => {
    expect(decodeResumeDataUrl("data:application/x-msdownload;base64,aGVsbG8=")).toBeNull();
  });

  it("rejects a file larger than the limit", () => {
    const oversized = Buffer.alloc(MAX_RESUME_FILE_BYTES + 1, 1).toString("base64");
    expect(decodeResumeDataUrl(`data:application/pdf;base64,${oversized}`)).toBeNull();
  });
});
