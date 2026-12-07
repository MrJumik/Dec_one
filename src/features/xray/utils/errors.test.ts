import { describe, expect, it } from "vitest";

import { toPublicXRayError, XRayServiceError } from "@/features/xray/utils/errors";

describe("X-Ray public errors", () => {
  it("keeps structured service errors", () => {
    const error = new XRayServiceError("MISSING_API_KEY", "SERPER_API_KEY is missing.", 503);

    expect(toPublicXRayError(error)).toEqual({
      code: "MISSING_API_KEY",
      message: "SERPER_API_KEY is missing.",
      status: 503,
    });
  });

  it("hides unexpected errors from clients", () => {
    const publicError = toPublicXRayError(new Error("database password leaked"));

    expect(publicError.code).toBe("UNKNOWN");
    expect(publicError.status).toBe(500);
    expect(publicError.message).not.toContain("password");
  });
});
