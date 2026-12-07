import type { GoogleSheetsImportRow, GoogleSheetsPreviewCandidate } from "@/lib/google/google-sheets.types";

export const PREVIEW_COLUMN_ALIASES = {
  fullName: [
    "full name",
    "fullname",
    "candidate name",
    "student name",
    "name",
    "candidate",
    "піб",
    "піб кандидата",
    "прізвище ім'я",
    "прізвище, ім'я",
    "ім'я",
  ],
  phone: [
    "phone",
    "phone number",
    "tel",
    "mobile",
    "telephone",
    "контактний номер телефону",
    "телефон",
    "номер телефону",
    "мобільний телефон",
  ],
  email: [
    "email",
    "e-mail",
    "email address",
    "електронна пошта",
    "пошта",
  ],
  appliedPosition: [
    "applied position",
    "position",
    "role",
    "job title",
    "job",
    "vacancy",
    "major",
    "class level",
    "вакансія",
    "посада",
    "бажана вакансія",
    "на яку вакансію",
  ],
  submissionDate: [
    "submission date",
    "submitted",
    "applied date",
    "date",
    "timestamp",
    "created",
    "created at",
    "позначка часу",
    "дата",
    "дата подання",
    "дата заповнення",
  ],
} as const;

export type PreviewColumnKey = keyof typeof PREVIEW_COLUMN_ALIASES;

export function normalizeHeader(value: string): string {
  return value.trim().toLowerCase();
}

export function findColumnIndex(headers: string[], aliases: readonly string[]): number {
  const normalizedHeaders = headers.map(normalizeHeader);

  for (const alias of aliases) {
    const exactIndex = normalizedHeaders.indexOf(alias);
    if (exactIndex >= 0) {
      return exactIndex;
    }
  }

  for (let index = 0; index < normalizedHeaders.length; index += 1) {
    const header = normalizedHeaders[index];
    if (!header) {
      continue;
    }

    if (aliases.some((alias) => header.includes(alias) || alias.includes(header))) {
      return index;
    }
  }

  return -1;
}

export function getCell(row: string[], index: number): string {
  if (index < 0) {
    return "";
  }

  return row[index]?.trim() ?? "";
}

export function buildColumnIndexMap(headers: string[]): Record<PreviewColumnKey, number> {
  return {
    fullName: findColumnIndex(headers, PREVIEW_COLUMN_ALIASES.fullName),
    phone: findColumnIndex(headers, PREVIEW_COLUMN_ALIASES.phone),
    email: findColumnIndex(headers, PREVIEW_COLUMN_ALIASES.email),
    appliedPosition: findColumnIndex(headers, PREVIEW_COLUMN_ALIASES.appliedPosition),
    submissionDate: findColumnIndex(headers, PREVIEW_COLUMN_ALIASES.submissionDate),
  };
}

export function mapRowsToPreviewCandidates(
  rows: string[][],
  headerRow = 1,
): GoogleSheetsPreviewCandidate[] {
  return mapRowsToImportRows(rows, headerRow).map((row) => ({
    id: row.id,
    fullName: row.fullName,
    phone: row.phone,
    email: row.email,
    appliedPosition: row.appliedPosition,
    submissionDate: row.submissionDate,
    birthDate: row.birthDate,
    resumeUrl: row.resumeUrl,
    questionnaire: row.questionnaire,
    isNew: true,
    importStatus: "new" as const,
  }));
}

export function mapRowsToImportRows(
  rows: string[][],
  headerRow = 1,
): GoogleSheetsImportRow[] {
  if (rows.length === 0) {
    return [];
  }

  const headerIndex = Math.max(0, headerRow - 1);
  const headers = rows[headerIndex] ?? [];
  const dataRows = rows.slice(headerIndex + 1);
  const columnIndexMap = buildColumnIndexMap(headers);
  const birthDateIndex = findColumnIndex(headers, [
    "birth date",
    "date of birth",
    "dob",
    "birthday",
    "дата народження",
  ]);
  const resumeUrlIndex = findColumnIndex(headers, [
    "resume url",
    "resume",
    "cv url",
    "cv link",
    "portfolio",
    "cv - резюме",
    "cv",
    "резюме",
    "посилання на резюме",
  ]);
  const mappedIndexes = [
    ...Object.values(columnIndexMap),
    birthDateIndex,
    resumeUrlIndex,
  ];

  return dataRows
    .filter((row) => row.some((cell) => cell.trim()))
    .map((row, index) => ({
      id: `preview-row-${headerIndex + index + 2}`,
      fullName: getCell(row, columnIndexMap.fullName),
      phone: getCell(row, columnIndexMap.phone),
      email: getCell(row, columnIndexMap.email),
      appliedPosition: getCell(row, columnIndexMap.appliedPosition),
      submissionDate: getCell(row, columnIndexMap.submissionDate),
      birthDate: getCell(row, birthDateIndex),
      resumeUrl: getCell(row, resumeUrlIndex),
      questionnaire: buildQuestionnaire(headers, row, mappedIndexes),
      isNew: true as const,
    }));
}

function buildQuestionnaire(
  headers: string[],
  row: string[],
  mappedIndexes: number[],
): Record<string, string> {
  const questionnaire: Record<string, string> = {};

  headers.forEach((header, index) => {
    if (!header.trim() || mappedIndexes.includes(index)) {
      return;
    }

    const answer = row[index]?.trim();
    if (!answer) {
      return;
    }

    questionnaire[header.trim()] = answer;
  });

  return questionnaire;
}
