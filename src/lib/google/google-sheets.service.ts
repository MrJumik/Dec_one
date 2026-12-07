import { google, type sheets_v4 } from "googleapis";

import { getGoogleAuth } from "@/lib/google/google-auth";

function getSpreadsheetId(): string {
  const spreadsheetId = process.env.GOOGLE_SPREADSHEET_ID?.trim();

  if (!spreadsheetId) {
    throw new Error("GOOGLE_SPREADSHEET_ID environment variable is not set");
  }

  return spreadsheetId;
}

async function getSheetsClient(): Promise<sheets_v4.Sheets> {
  const auth = getGoogleAuth();

  return google.sheets({ version: "v4", auth });
}

export async function getSpreadsheet(): Promise<sheets_v4.Schema$Spreadsheet> {
  const sheets = await getSheetsClient();
  const spreadsheetId = getSpreadsheetId();

  const response = await sheets.spreadsheets.get({
    spreadsheetId,
  });

  if (!response.data) {
    throw new Error("Google Sheets returned an empty spreadsheet response");
  }

  return response.data;
}

export async function getSheetNames(): Promise<string[]> {
  const spreadsheet = await getSpreadsheet();

  return (
    spreadsheet.sheets
      ?.map((sheet) => sheet.properties?.title)
      .filter((title): title is string => Boolean(title)) ?? []
  );
}

export async function getRows(sheetName: string): Promise<string[][]> {
  const sheets = await getSheetsClient();
  const spreadsheetId = getSpreadsheetId();

  const response = await sheets.spreadsheets.values.get({
    spreadsheetId,
    range: sheetName,
  });

  return (response.data.values ?? []) as string[][];
}
