export const GOOGLE_CALENDAR_SCOPES = {
  internal: [
    "openid",
    "email",
    "profile",
    "https://www.googleapis.com/auth/calendar.events",
    "https://www.googleapis.com/auth/calendar.freebusy",
  ],
  external: ["https://www.googleapis.com/auth/calendar.freebusy"],
} as const;

export type GoogleCalendarOwnerKind = keyof typeof GOOGLE_CALENDAR_SCOPES;

export interface GoogleCalendarConfig {
  clientId: string;
  clientSecret: string;
  redirectUri: string;
  tokenSecret: string;
}

export class GoogleCalendarConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "GoogleCalendarConfigError";
  }
}

/** Server-only. Never import this module from a client component. */
export function getGoogleCalendarConfig(): GoogleCalendarConfig {
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();
  const redirectUri = process.env.GOOGLE_REDIRECT_URI?.trim();
  const tokenSecret = process.env.CALENDAR_TOKEN_ENCRYPTION_KEY?.trim();

  const missing: string[] = [];
  if (!clientId) missing.push("GOOGLE_CLIENT_ID");
  if (!clientSecret) missing.push("GOOGLE_CLIENT_SECRET");
  if (!redirectUri) missing.push("GOOGLE_REDIRECT_URI");
  if (!tokenSecret) missing.push("CALENDAR_TOKEN_ENCRYPTION_KEY");
  if (missing.length > 0) {
    throw new GoogleCalendarConfigError(
      `Google Calendar integration is not configured: ${missing.join(", ")}.`
    );
  }

  return {
    clientId: clientId as string,
    clientSecret: clientSecret as string,
    redirectUri: redirectUri as string,
    tokenSecret: tokenSecret as string,
  };
}

export function isGoogleCalendarConfigured(): boolean {
  try {
    getGoogleCalendarConfig();
    return true;
  } catch {
    return false;
  }
}
