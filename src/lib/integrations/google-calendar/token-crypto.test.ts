import { afterEach, beforeEach, describe, expect, it } from "vitest";

import {
  decryptGoogleTokens,
  encryptGoogleTokens,
  type GoogleTokenPayload,
} from "@/lib/integrations/google-calendar/token-crypto";

const secret = "unit-test-calendar-secret";

const payload: GoogleTokenPayload = {
  accessToken: "access-token-secret",
  refreshToken: "refresh-token-secret",
  scope: "https://www.googleapis.com/auth/calendar.freebusy",
  expiryDate: 1_800_000_000_000,
};

describe("Google Calendar token crypto", () => {
  beforeEach(() => {
    process.env.GOOGLE_CLIENT_ID = "client";
    process.env.GOOGLE_CLIENT_SECRET = "secret";
    process.env.GOOGLE_REDIRECT_URI = "http://localhost/api/calendar/connections/callback";
    process.env.CALENDAR_TOKEN_ENCRYPTION_KEY = secret;
  });

  afterEach(() => {
    delete process.env.GOOGLE_CLIENT_ID;
    delete process.env.GOOGLE_CLIENT_SECRET;
    delete process.env.GOOGLE_REDIRECT_URI;
    delete process.env.CALENDAR_TOKEN_ENCRYPTION_KEY;
  });

  it("encrypts and decrypts token payloads without storing plaintext", () => {
    const encrypted = encryptGoogleTokens(payload);

    expect(encrypted).not.toContain(payload.accessToken);
    expect(encrypted).not.toContain(payload.refreshToken ?? "");
    expect(decryptGoogleTokens(encrypted)).toEqual(payload);
  });

  it("rejects tampered ciphertext", () => {
    const encrypted = encryptGoogleTokens(payload);
    const [iv, tag, ciphertext] = encrypted.split(":");
    const last = ciphertext.slice(-1);
    const flipped = last === "A" ? "B" : "A";
    const altered = `${iv}:${tag}:${ciphertext.slice(0, -1)}${flipped}`;

    expect(() => decryptGoogleTokens(altered)).toThrow();
  });

  it("rejects malformed stored payloads", () => {
    expect(() => decryptGoogleTokens("broken")).toThrow();
  });
});
