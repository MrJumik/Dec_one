export const MAX_RESUME_FILE_BYTES = 5 * 1024 * 1024;

export const ALLOWED_RESUME_MIME_TYPES = [
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "text/plain",
] as const;

export type ResumeMimeType = (typeof ALLOWED_RESUME_MIME_TYPES)[number];

const DATA_URL_PATTERN = /^data:([a-z0-9.+-]+\/[a-z0-9.+-]+);base64,([A-Za-z0-9+/]+={0,2})$/i;
const MAX_ENCODED_LENGTH = Math.ceil((MAX_RESUME_FILE_BYTES * 4) / 3) + 8;

export function isAllowedResumeMimeType(value: string): value is ResumeMimeType {
  return (ALLOWED_RESUME_MIME_TYPES as readonly string[]).includes(value.toLowerCase());
}

/** Decodes a bounded base64 resume data URL without trusting its declared type. */
export function decodeResumeDataUrl(
  dataUrl: string,
  expectedMimeType?: string
): { bytes: Buffer; mimeType: ResumeMimeType } | null {
  if (typeof dataUrl !== "string" || dataUrl.length > MAX_ENCODED_LENGTH + 128) return null;

  const match = DATA_URL_PATTERN.exec(dataUrl);
  if (!match) return null;

  const mimeType = match[1].toLowerCase();
  if (!isAllowedResumeMimeType(mimeType)) return null;
  if (expectedMimeType && mimeType !== expectedMimeType.toLowerCase()) return null;

  const encoded = match[2];
  if (encoded.length > MAX_ENCODED_LENGTH || encoded.length % 4 !== 0) return null;

  const bytes = Buffer.from(encoded, "base64");
  if (bytes.length === 0 || bytes.length > MAX_RESUME_FILE_BYTES) return null;
  if (bytes.toString("base64") !== encoded) return null;

  return { bytes, mimeType };
}
