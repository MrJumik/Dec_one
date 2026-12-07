import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";

import { isAllowedApiMutation } from "@/lib/auth/csrf";

function request(
  method: string,
  headers: Record<string, string> = {},
  path = "/api/local/entities"
): NextRequest {
  return new NextRequest(`http://localhost:3000${path}`, { method, headers });
}

describe("isAllowedApiMutation", () => {
  it("allows same-origin mutations", () => {
    expect(isAllowedApiMutation(request("POST", { origin: "http://localhost:3000" }))).toBe(true);
  });

  it("rejects explicit cross-site origins", () => {
    expect(isAllowedApiMutation(request("DELETE", { origin: "https://evil.example" }))).toBe(false);
  });

  it("rejects same-site but cross-origin requests", () => {
    expect(
      isAllowedApiMutation(
        request("PUT", { "sec-fetch-site": "same-site", origin: "https://sub.example" })
      )
    ).toBe(false);
  });

  it("allows non-browser clients without an origin header", () => {
    expect(isAllowedApiMutation(request("PUT"))).toBe(true);
  });

  it("does not gate reads", () => {
    expect(isAllowedApiMutation(request("GET", { origin: "https://evil.example" }))).toBe(true);
  });

  it("exempts bridge mutations from browser-origin CSRF checks", () => {
    expect(
      isAllowedApiMutation(
        request(
          "POST",
          { origin: "chrome-extension://abcdefghijklmnop" },
          "/api/bridge/v1/candidates"
        )
      )
    ).toBe(true);
  });
});
