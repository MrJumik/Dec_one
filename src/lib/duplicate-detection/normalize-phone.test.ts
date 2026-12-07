import { describe, expect, it } from "vitest";

import {
  canonicalizePhone,
  phonesMatch,
} from "@/lib/duplicate-detection/normalize-phone";

describe("canonicalizePhone", () => {
  it("treats +380, 380, and 0-prefixed numbers as the same", () => {
    expect(canonicalizePhone("+380671112233")).toBe("380671112233");
    expect(canonicalizePhone("380671112233")).toBe("380671112233");
    expect(canonicalizePhone("0671112233")).toBe("380671112233");
  });

  it("matches equivalent formats via phonesMatch", () => {
    expect(phonesMatch("+380671112233", "0671112233")).toBe(true);
    expect(phonesMatch("380671112233", "0671112233")).toBe(true);
    expect(phonesMatch("+380671112233", "380671112233")).toBe(true);
  });
});
