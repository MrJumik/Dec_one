import type { CandidateImportMeta } from "@/features/candidates/types/candidate-import.types";

const IMPORT_META_MARKER = "\n__DECEMBER_ONE_IMPORT_META__";

export function encodeCandidateNotes(
  userNotes: string | undefined,
  meta: CandidateImportMeta,
): string {
  const base = userNotes?.trim() ?? "";
  const payload = `${IMPORT_META_MARKER}${JSON.stringify(meta)}`;
  return base ? `${base}${payload}` : payload.trimStart();
}

export function decodeCandidateNotes(notes: string | undefined): {
  userNotes?: string;
  importMeta?: CandidateImportMeta;
} {
  if (!notes?.includes(IMPORT_META_MARKER)) {
    return { userNotes: notes?.trim() || undefined };
  }

  const [userNotes, metaJson] = notes.split(IMPORT_META_MARKER);
  if (!metaJson) {
    return { userNotes: userNotes.trim() || undefined };
  }

  try {
    const importMeta = JSON.parse(metaJson) as CandidateImportMeta;
    return {
      userNotes: userNotes.trim() || undefined,
      importMeta,
    };
  } catch {
    return { userNotes: notes.trim() || undefined };
  }
}

export function normalizePersonName(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, " ");
}
