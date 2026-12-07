import { format, isValid, parseISO } from "date-fns";

import {
  ACCEPTED_CV_MIME_TYPES,
  ACCEPTED_DOCUMENT_MIME_TYPES,
  MAX_DOCUMENT_FILE_SIZE_BYTES,
  REQUIRED_CANDIDATE_DOCUMENT_TYPES,
} from "@/features/candidates/constants/candidate-documents.constants";
import type {
  CandidateDocument,
  CandidateDocumentType,
  DocumentSlotStatus,
} from "@/features/candidates/types/candidate.types";

const IMAGE_MIME_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"] as const;
const PASSPORT_JPEG_QUALITY = 0.78;

function matchesMimeType(
  file: File,
  mimeTypes: readonly string[]
): boolean {
  return mimeTypes.includes(file.type);
}

function extensionOf(fileName: string): string {
  return fileName.toLowerCase().split(".").at(-1) ?? "";
}

function isImageFile(file: File): boolean {
  return (
    matchesMimeType(file, IMAGE_MIME_TYPES) ||
    ["jpg", "jpeg", "png", "webp", "gif"].includes(extensionOf(file.name))
  );
}

function isPdfFile(file: File): boolean {
  return file.type === "application/pdf" || extensionOf(file.name) === "pdf";
}

export function isAcceptedDocumentFile(
  file: File,
  type?: CandidateDocumentType
): boolean {
  if (type === "cv") {
    const extension = extensionOf(file.name);
    return (
      matchesMimeType(file, ACCEPTED_CV_MIME_TYPES) ||
      ["pdf", "docx", "txt"].includes(extension)
    );
  }

  if (type === "passport" || type === "tax_number") {
    return isImageFile(file);
  }

  if (type === "reserve_plus") {
    return isPdfFile(file);
  }

  return matchesMimeType(file, ACCEPTED_DOCUMENT_MIME_TYPES);
}

export function isDocumentFileTooLarge(file: File): boolean {
  return file.size > MAX_DOCUMENT_FILE_SIZE_BYTES;
}

export function allowsMultipleDocumentFiles(type: CandidateDocumentType): boolean {
  return type === "passport";
}

export function getDocumentAccept(type: CandidateDocumentType): string {
  if (type === "cv") return ".pdf,.docx,.txt";
  if (type === "passport" || type === "tax_number") return ".jpg,.jpeg,.png,.webp,.gif";
  if (type === "reserve_plus") return ".pdf";
  return ".pdf,.jpg,.jpeg,.png,.webp,.gif";
}

export function getDocumentInputHintKey(
  type: CandidateDocumentType
): "fileHint" | "fileHintCv" | "fileHintPassport" | "fileHintTaxNumber" | "fileHintReservePlus" {
  if (type === "cv") return "fileHintCv";
  if (type === "passport") return "fileHintPassport";
  if (type === "tax_number") return "fileHintTaxNumber";
  if (type === "reserve_plus") return "fileHintReservePlus";
  return "fileHint";
}

export function detectReservePlusDocument(file: File): boolean {
  const name = file.name.trim();
  return /^e?vod_/i.test(name) && isPdfFile(file);
}

export const MAX_PASSPORT_PHOTOS = 10;
export const MAX_PASSPORT_PHOTO_SOURCE_SIZE_BYTES = 30 * 1024 * 1024;

export function isPassportPhotoSourceTooLarge(file: File): boolean {
  return file.size > MAX_PASSPORT_PHOTO_SOURCE_SIZE_BYTES;
}

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      URL.revokeObjectURL(url);
      resolve(image);
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("passport-image-load-failed"));
    };
    image.src = url;
  });
}

function drawImageContained(
  context: CanvasRenderingContext2D,
  image: HTMLImageElement,
  x: number,
  y: number,
  width: number,
  height: number
): void {
  const scale = Math.min(width / image.width, height / image.height);
  const drawWidth = Math.max(1, Math.round(image.width * scale));
  const drawHeight = Math.max(1, Math.round(image.height * scale));
  context.drawImage(
    image,
    Math.round(x + (width - drawWidth) / 2),
    Math.round(y + (height - drawHeight) / 2),
    drawWidth,
    drawHeight
  );
}

function canvasToBlob(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("passport-canvas-export-failed"))),
      "image/jpeg",
      quality
    );
  });
}

/** Composes selected passport photos into one compressed JPEG sheet. */
async function composePassportSheet(
  images: HTMLImageElement[],
  scale: number
): Promise<HTMLCanvasElement> {
  const columns = images.length > 1 ? 2 : 1;
  const cellWidth = Math.max(320, Math.round(900 * scale));
  const maxCellHeight = Math.max(480, Math.round(1600 * scale));
  const gap = Math.max(8, Math.round(20 * scale));
  const rows = Math.ceil(images.length / columns);

  const cellHeights = images.map((image) => {
    const proportional = Math.round(cellWidth * (image.height / image.width));
    return Math.max(1, Math.min(maxCellHeight, proportional));
  });

  const rowHeights: number[] = [];
  for (let row = 0; row < rows; row += 1) {
    const start = row * columns;
    rowHeights.push(Math.max(...cellHeights.slice(start, start + columns)));
  }

  const width = columns * cellWidth + (columns - 1) * gap;
  const height = rowHeights.reduce((sum, value) => sum + value, 0) + (rows - 1) * gap;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;

  const context = canvas.getContext("2d");
  if (!context) {
    throw new Error("passport-canvas-unavailable");
  }

  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, width, height);

  images.forEach((image, index) => {
    const row = Math.floor(index / columns);
    const column = index % columns;
    const y = rowHeights.slice(0, row).reduce((sum, value) => sum + value, 0) + row * gap;
    const x = column * (cellWidth + gap);
    drawImageContained(context, image, x, y, cellWidth, rowHeights[row]);
  });

  return canvas;
}

/**
 * Compresses one or more passport photos into a single JPEG that fits the
 * document size limit. Browser-only: uses canvas rendering.
 */
export async function createCompressedPassportFile(files: File[]): Promise<File> {
  if (typeof document === "undefined") {
    throw new Error("passport-compression-is-client-only");
  }
  if (files.length === 0) {
    throw new Error("passport-photos-required");
  }

  const images = await Promise.all(files.map(loadImage));

  try {
    let scale = 1;
    let quality = PASSPORT_JPEG_QUALITY;

    for (let attempt = 0; attempt < 6; attempt += 1) {
      const canvas = await composePassportSheet(images, scale);
      try {
        const blob = await canvasToBlob(canvas, quality);
        if (blob.size <= MAX_DOCUMENT_FILE_SIZE_BYTES) {
          return new File([blob], `passport_${Date.now()}.jpg`, { type: "image/jpeg" });
        }
      } finally {
        canvas.width = 0;
        canvas.height = 0;
      }

      quality = Math.max(0.42, quality - 0.1);
      if (attempt >= 2) {
        scale *= 0.82;
      }
    }
  } finally {
    for (const image of images) {
      image.src = "";
    }
  }

  throw new Error("passport-compression-failed");
}

export function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        resolve(reader.result);
        return;
      }
      reject(new Error("Failed to read file"));
    };
    reader.onerror = () => reject(reader.error ?? new Error("Failed to read file"));
    reader.readAsDataURL(file);
  });
}

const RESUME_EXTENSIONS = ["pdf", "doc", "docx", "txt"] as const;
const RESUME_MIME_TYPES = [
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "text/plain",
] as const;
const RESUME_MIME_BY_EXTENSION: Record<(typeof RESUME_EXTENSIONS)[number], string> = {
  pdf: "application/pdf",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  txt: "text/plain",
};

type ResumeValidationResult =
  | { ok: true }
  | { ok: false; messageKey: "unsupportedType" | "tooLarge" };

/** Shared attachment validation for manual upload and CV import. */
export function validateResumeFile(file: File): ResumeValidationResult {
  const extension = file.name.toLowerCase().split(".").at(-1) ?? "";
  const isAccepted =
    RESUME_EXTENSIONS.includes(extension as (typeof RESUME_EXTENSIONS)[number]) ||
    RESUME_MIME_TYPES.includes(file.type as (typeof RESUME_MIME_TYPES)[number]);

  if (!isAccepted) {
    return { ok: false, messageKey: "unsupportedType" };
  }

  if (file.size > MAX_DOCUMENT_FILE_SIZE_BYTES) {
    return { ok: false, messageKey: "tooLarge" };
  }

  return { ok: true };
}

export async function createResumeDocumentFromFile(
  file: File,
  uploadedBy: string
): Promise<CandidateDocument> {
  const extension = file.name.toLowerCase().split(".").at(-1) ?? "";
  const mimeType =
    file.type ||
    RESUME_MIME_BY_EXTENSION[extension as (typeof RESUME_EXTENSIONS)[number]] ||
    `application/${extension}`;

  return {
    id: createDocumentId(),
    type: "cv",
    label: "CV",
    fileName: file.name,
    fileDataUrl: await readFileAsDataUrl(file),
    mimeType,
    uploadedAt: new Date().toISOString(),
    uploadedBy,
  };
}

export function isPdfDocument(document: CandidateDocument): boolean {
  return (
    document.mimeType === "application/pdf" || /\.pdf$/i.test(document.fileName)
  );
}

export function isImageDocument(document: CandidateDocument): boolean {
  return document.mimeType.startsWith("image/");
}

const SAFE_DATA_URL_MIME_TYPES = [
  "application/pdf",
  "image/png",
  "image/jpeg",
  "image/webp",
  "text/plain",
] as const;

export function isSafeDocumentUrl(value: string | null | undefined): boolean {
  if (!value) {
    return false;
  }

  const trimmed = value.trim();

  if (trimmed.startsWith("/api/local/candidate-files/")) {
    return !trimmed.startsWith("//") && !trimmed.includes("\\");
  }

  if (trimmed.toLowerCase().startsWith("blob:")) {
    return true;
  }

  const dataUrlMatch = /^data:([^;,]+)[;,]/i.exec(trimmed);
  const mimeType = dataUrlMatch?.[1]?.toLowerCase();

  return SAFE_DATA_URL_MIME_TYPES.some((allowed) => allowed === mimeType);
}

export function downloadCandidateDocument(
  document: CandidateDocument,
  candidateName: string
): void {
  const anchor = window.document.createElement("a");
  const source = document.fileDataUrl ?? document.filePath;

  if (source && isSafeDocumentUrl(source)) {
    anchor.href = source;
    anchor.download = document.fileName;
    anchor.click();
    return;
  }

  const content = [
    "December One Recruitment CRM — Document",
    "================================",
    "",
    `Document Type: ${document.label}`,
    `Candidate: ${candidateName}`,
    `File: ${document.fileName}`,
    `Uploaded: ${document.uploadedAt}`,
    `Uploaded by: ${document.uploadedBy}`,
    document.notes ? `Notes: ${document.notes}` : "",
    "",
    "This is a placeholder export for legacy mock documents.",
  ]
    .filter(Boolean)
    .join("\n");

  const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  anchor.href = url;
  anchor.download = document.fileName.replace(/\.pdf$/i, ".txt");
  anchor.click();
  URL.revokeObjectURL(url);
}

export function getDocumentSlotStatus(
  type: CandidateDocumentType,
  documents: CandidateDocument[]
): DocumentSlotStatus {
  const doc = documents.find((entry) => entry.type === type);
  if (!doc) {
    return "missing";
  }
  if (doc.verificationStatus === "pending") {
    return "pending";
  }
  return "uploaded";
}

export function getRequiredDocumentStatuses(
  documents: CandidateDocument[]
): { type: CandidateDocumentType; status: DocumentSlotStatus }[] {
  return REQUIRED_CANDIDATE_DOCUMENT_TYPES.map((type) => ({
    type,
    status: getDocumentSlotStatus(type, documents),
  }));
}

export function formatDocumentUploadDate(uploadedAt: string): string {
  const value = uploadedAt.includes("T") ? uploadedAt : `${uploadedAt}T12:00:00`;
  const parsed = parseISO(value);
  return isValid(parsed) ? format(parsed, "MMM d, yyyy") : uploadedAt;
}

export function createDocumentId(): string {
  return `doc-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function normalizeLegacyDocumentType(
  type: string
): CandidateDocumentType {
  const legacyMap: Record<string, CandidateDocumentType> = {
    id: "passport",
    id_card: "passport",
    tax: "tax_number",
    reserve: "reserve_plus",
    registration: "other",
  };

  if (Object.prototype.hasOwnProperty.call(legacyMap, type)) {
    return legacyMap[type];
  }

  return type as CandidateDocumentType;
}

export function normalizeCandidateDocument(
  document: CandidateDocument
): CandidateDocument {
  return {
    ...document,
    type: normalizeLegacyDocumentType(document.type),
    mimeType: document.mimeType ?? "application/pdf",
    uploadedBy: document.uploadedBy ?? "System",
    verificationStatus: document.verificationStatus ?? "verified",
  };
}
