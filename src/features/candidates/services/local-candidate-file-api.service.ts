"use client";

import type {
  CandidateDocument,
  UploadCandidateDocumentInput,
} from "@/features/candidates/types/candidate.types";

const BASE_PATH = "/api/local/candidate-files";

async function parseResponse(response: Response): Promise<CandidateDocument> {
  const payload = (await response.json().catch(() => null)) as {
    data?: CandidateDocument;
    message?: string;
  } | null;

  if (!response.ok || !payload?.data) {
    throw new Error(payload?.message ?? `File request failed (${response.status}).`);
  }

  return payload.data;
}

/** Stores a browser-generated document (from create form) on the server. */
async function persistDocument(document: CandidateDocument): Promise<CandidateDocument> {
  if (!document.fileDataUrl || document.filePath) {
    return document;
  }

  return parseResponse(
    await fetch(BASE_PATH, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ document }),
    })
  );
}

async function uploadFile(
  input: UploadCandidateDocumentInput,
  label: string
): Promise<CandidateDocument> {
  const form = new FormData();
  form.set("file", input.file);
  form.set("type", input.type);
  form.set("label", label);
  form.set("uploadedBy", input.uploadedBy);
  if (input.notes) form.set("notes", input.notes);
  if (input.verificationStatus) form.set("verificationStatus", input.verificationStatus);

  return parseResponse(await fetch(BASE_PATH, { method: "POST", body: form }));
}

async function deleteFile(
  filePath: string | undefined | null,
  candidateId?: string
): Promise<void> {
  if (!filePath) return;
  const name = filePath.split("/").pop();
  if (!name) return;

  const query = candidateId ? `?candidateId=${encodeURIComponent(candidateId)}` : "";
  await fetch(`${BASE_PATH}/${encodeURIComponent(name)}${query}`, {
    method: "DELETE",
  }).catch(() => undefined);
}

export const localCandidateFileApi = {
  persistDocument,
  uploadFile,
  deleteFile,
};
