import path from "node:path";

import { google } from "googleapis";

const SPREADSHEETS_READONLY_SCOPE = "https://www.googleapis.com/auth/spreadsheets.readonly";

const SERVICE_ACCOUNT_KEY_FILE = path.join(
  process.cwd(),
  "credentials",
  "google-service-account.json",
);

type GoogleAuthClient = InstanceType<typeof google.auth.GoogleAuth>;

let googleAuth: GoogleAuthClient | null = null;

function createGoogleAuth(): GoogleAuthClient {
  return new google.auth.GoogleAuth({
    keyFile: SERVICE_ACCOUNT_KEY_FILE,
    scopes: [SPREADSHEETS_READONLY_SCOPE],
  });
}

export function getGoogleAuth(): GoogleAuthClient {
  googleAuth ??= createGoogleAuth();
  return googleAuth;
}
