import { google } from "googleapis";

import {
  getGoogleCalendarConfig,
  GOOGLE_CALENDAR_SCOPES,
  type GoogleCalendarOwnerKind,
} from "@/lib/integrations/google-calendar/config";
import type { GoogleTokenPayload } from "@/lib/integrations/google-calendar/token-crypto";

export interface GoogleOAuthTokenResult {
  tokens: GoogleTokenPayload;
  googleAccountEmail: string | null;
}

function createOAuth2Client() {
  const config = getGoogleCalendarConfig();
  return new google.auth.OAuth2(config.clientId, config.clientSecret, config.redirectUri);
}

export function buildGoogleCalendarAuthUrl(input: {
  ownerKind: GoogleCalendarOwnerKind;
  state: string;
}): string {
  const client = createOAuth2Client();
  return client.generateAuthUrl({
    access_type: "offline",
    prompt: "consent",
    include_granted_scopes: true,
    scope: [...GOOGLE_CALENDAR_SCOPES[input.ownerKind]],
    state: input.state,
  });
}

function toTokenPayload(credentials: {
  access_token?: string | null;
  refresh_token?: string | null;
  scope?: string | null;
  token_type?: string | null;
  expiry_date?: number | null;
}): GoogleTokenPayload {
  if (!credentials.access_token) {
    throw new Error("Google did not return an access token.");
  }
  return {
    accessToken: credentials.access_token,
    refreshToken: credentials.refresh_token ?? undefined,
    scope: credentials.scope ?? undefined,
    tokenType: credentials.token_type ?? undefined,
    expiryDate: credentials.expiry_date ?? undefined,
  };
}

/** Exchanges an authorization code and, when available, reads the Google email. */
export async function exchangeGoogleCalendarCode(code: string): Promise<GoogleOAuthTokenResult> {
  const client = createOAuth2Client();
  const { tokens } = await client.getToken(code);
  const payload = toTokenPayload(tokens);
  client.setCredentials(tokens);

  let googleAccountEmail: string | null = null;
  try {
    const userinfo = await google.oauth2({ version: "v2", auth: client }).userinfo.get();
    googleAccountEmail = userinfo.data.email ?? null;
  } catch {
    // External connections are intentionally freebusy-only and cannot call
    // userinfo. The caller supplies the external person's contact label.
  }

  return { tokens: payload, googleAccountEmail };
}

export interface GoogleRefreshedTokens {
  tokens: GoogleTokenPayload;
  /** True when Google rotated the refresh token and storage must be updated. */
  rotated: boolean;
}

export async function refreshGoogleCalendarTokens(
  current: GoogleTokenPayload
): Promise<GoogleRefreshedTokens> {
  if (!current.refreshToken) {
    throw new Error("Google refresh token is unavailable. Reconnect the calendar.");
  }

  const client = createOAuth2Client();
  client.setCredentials({
    access_token: current.accessToken,
    refresh_token: current.refreshToken,
    expiry_date: current.expiryDate,
    scope: current.scope,
    token_type: current.tokenType,
  });
  const { credentials } = await client.refreshAccessToken();
  const tokens = toTokenPayload({
    ...credentials,
    refresh_token: credentials.refresh_token ?? current.refreshToken,
  });

  return {
    tokens,
    rotated: Boolean(credentials.refresh_token && credentials.refresh_token !== current.refreshToken),
  };
}

export function createAuthenticatedClient(tokens: GoogleTokenPayload) {
  const client = createOAuth2Client();
  client.setCredentials({
    access_token: tokens.accessToken,
    refresh_token: tokens.refreshToken,
    expiry_date: tokens.expiryDate,
    scope: tokens.scope,
    token_type: tokens.tokenType,
  });
  return client;
}

export function isGoogleAuthError(error: unknown): boolean {
  const status = (error as { code?: number; response?: { status?: number } } | null)?.code ??
    (error as { response?: { status?: number } } | null)?.response?.status;
  return status === 401 || status === 403;
}
