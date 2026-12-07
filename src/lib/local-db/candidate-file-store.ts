import { randomUUID } from "node:crypto";
import { mkdirSync, readFileSync, unlinkSync, writeFileSync } from "node:fs";
import path from "node:path";

const MAX_FILE_SIZE = 20 * 1024 * 1024;
const STORED_NAME_PATTERN = /^[0-9a-f-]{36}(?:\.[a-z0-9]{1,10})?$/i;
export const CANDIDATE_FILE_PATH_PREFIX = "/api/local/candidate-files/";

const MIME_BY_EXTENSION: Record<string, string> = {
  pdf: "application/pdf",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
  txt: "text/plain",
};

const EXTENSION_BY_MIME: Record<string, string> = Object.fromEntries(
  Object.entries(MIME_BY_EXTENSION).map(([extension, mime]) => [mime, extension])
);

function getUploadDir(): string {
  return process.env.LOCAL_UPLOAD_DIR ?? path.join(process.cwd(), "data", "uploads");
}

function sanitizeExtension(fileName: string, mimeType: string): string {
  const fromName = path.extname(fileName).replace(/^\./, "").toLowerCase();
  const candidate = fromName || EXTENSION_BY_MIME[mimeType.toLowerCase()] || "";
  return candidate.replace(/[^a-z0-9]/gi, "").slice(0, 10).toLowerCase();
}

function resolveStoredPath(storedName: string): string | null {
  if (!STORED_NAME_PATTERN.test(storedName)) return null;

  const root = path.resolve(getUploadDir());
  const resolved = path.resolve(root, storedName);
  // A stored name is a single generated file name; never allow a nested or
  // escaped path even if the upload directory is configured semantically.
  if (path.dirname(resolved) !== root) return null;
  return resolved;
}

export function isCandidateFileStoredName(value: unknown): value is string {
  return typeof value === "string" && STORED_NAME_PATTERN.test(value);
}

/** Only the exact local file endpoint shape is accepted as a candidate document path. */
export function storedNameFromCandidateFilePath(filePath: string | undefined | null): string | null {
  if (typeof filePath !== "string" || !filePath.startsWith(CANDIDATE_FILE_PATH_PREFIX)) {
    return null;
  }

  const storedName = filePath.slice(CANDIDATE_FILE_PATH_PREFIX.length);
  return isCandidateFileStoredName(storedName) ? storedName : null;
}

export function storedNameFromFilePath(filePath: string | undefined | null): string | null {
  if (!filePath) return null;
  const name = filePath.split("/").pop() ?? "";
  return isCandidateFileStoredName(name) ? name : null;
}

export function saveCandidateFile(input: {
  fileName: string;
  mimeType: string;
  bytes: Buffer;
}): { filePath: string; storedName: string } {
  if (input.bytes.length === 0) {
    throw new Error("Uploaded file is empty.");
  }
  if (input.bytes.length > MAX_FILE_SIZE) {
    throw new Error("Uploaded file is too large.");
  }

  const extension = sanitizeExtension(input.fileName, input.mimeType);
  const storedName = extension ? `${randomUUID()}.${extension}` : randomUUID();
  const uploadDir = getUploadDir();
  mkdirSync(uploadDir, { recursive: true });
  writeFileSync(path.join(uploadDir, storedName), input.bytes);

  return {
    filePath: `/api/local/candidate-files/${storedName}`,
    storedName,
  };
}

export function saveCandidateFileFromDataUrl(input: {
  fileName: string;
  mimeType: string;
  dataUrl: string;
}): { filePath: string; storedName: string } {
  const match = /^data:([^;,]+)?(;base64)?,([\s\S]*)$/.exec(input.dataUrl);
  if (!match) {
    throw new Error("Invalid file data URL.");
  }

  const mimeType = match[1] || input.mimeType;
  const bytes = match[2]
    ? Buffer.from(match[3], "base64")
    : Buffer.from(decodeURIComponent(match[3]), "utf8");

  return saveCandidateFile({ fileName: input.fileName, mimeType, bytes });
}

export function readCandidateFile(storedName: string): { bytes: Buffer; mimeType: string } | null {
  const filePath = resolveStoredPath(storedName);
  if (!filePath) return null;

  try {
    const bytes = readFileSync(filePath);
    const extension = path.extname(storedName).replace(/^\./, "").toLowerCase();
    return {
      bytes,
      mimeType: MIME_BY_EXTENSION[extension] ?? "application/octet-stream",
    };
  } catch {
    return null;
  }
}

export function deleteCandidateFile(filePath: string | undefined | null): void {
  const storedName = storedNameFromFilePath(filePath);
  const resolved = storedName ? resolveStoredPath(storedName) : null;
  if (!resolved) return;

  try {
    unlinkSync(resolved);
  } catch {
    // A missing file is already in the desired state.
  }
}
