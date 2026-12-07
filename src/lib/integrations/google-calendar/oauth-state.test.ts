import { afterEach, beforeEach, describe, expect, it } from "vitest";

import {
  createGoogleOAuthState,
  verifyGoogleOAuthState,
} from "@/lib/integrations/google-calendar/oauth-state";

describe("Google Calendar OAuth state", () => {
  beforeEach(() => {
    process.env.GOOGLE_CLIENT_ID = "client";
    process.env.GOOGLE_CLIENT_SECRET = "secret";
    process.env.GOOGLE_REDIRECT_URI = "http://localhost/api/calendar/connections/callback";
    process.env.CALENDAR_TOKEN_ENCRYPTION_KEY = "state-secret";
  });

  afterEach(() => {
    delete process.env.GOOGLE_CLIENT_ID;
    delete process.env.GOOGLE_CLIENT_SECRET;
    delete process.env.GOOGLE_REDIRECT_URI;
    delete process.env.CALENDAR_TOKEN_ENCRYPTION_KEY;
  });

  it("round-trips signed state", () => {
    const value = createGoogleOAuthState({
      actorId: "user-1",
      ownerKind: "internal",
      ownerUserId: "user-1",
    });
    const state = verifyGoogleOAuthState(value);

    expect(state).toMatchObject({
      actorId: "user-1",
      ownerKind: "internal",
      ownerUserId: "user-1",
    });
  });

  it("rejects a forged signature", () => {
    const value = createGoogleOAuthState({
      actorId: "user-1",
      ownerKind: "internal",
      ownerUserId: "user-1",
    });
    const [payload] = value.split(".");

    expect(verifyGoogleOAuthState(`${payload}.forged`)).toBeNull();
  });

  it("rejects expired state", () => {
    const value = createGoogleOAuthState(
      {
        actorId: "user-1",
        ownerKind: "external",
        externalPersonId: "person-1",
      },
      -1
    );

    expect(verifyGoogleOAuthState(value)).toBeNull();
  });

  it("rejects state without an owner", () => {
    const value = createGoogleOAuthState({ actorId: "user-1", ownerKind: "internal" });
    expect(verifyGoogleOAuthState(value)).toBeNull();
  });
});
