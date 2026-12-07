import { isPresentationMode } from "@/lib/demo/config";

export type CandidateStorageDriver =
  | "presentation"
  | "local-sqlite"
  | "local-postgres";

/**
 * Candidate persistence is selected independently from the rest of the
 * presentation/demo experience. This lets a local demo keep its offline UI
 * while candidates are stored durably by the Next.js server.
 */
export function getCandidateStorageDriver(): CandidateStorageDriver {
  const configured = process.env.NEXT_PUBLIC_CANDIDATE_STORAGE_DRIVER?.trim();

  if (configured === "local-sqlite" || configured === "local-postgres") {
    return configured;
  }

  return isPresentationMode() ? "presentation" : "local-postgres";
}

/** True for any server-authoritative local driver (SQLite or PostgreSQL). */
export function isLocalServerDriver(): boolean {
  const driver = getCandidateStorageDriver();
  return driver === "local-sqlite" || driver === "local-postgres";
}

/**
 * Legacy name kept so existing client stores, import markers and API paths do
 * not need to change when the local backend switches to PostgreSQL.
 */
export function isLocalSqliteDriver(): boolean {
  return isLocalServerDriver();
}

export function isLocalPostgresDriver(): boolean {
  return getCandidateStorageDriver() === "local-postgres";
}

/** Server-authoritative drivers must not be overridden by browser extension state. */
export function isServerAuthoritativeCandidateDriver(): boolean {
  return getCandidateStorageDriver() !== "presentation";
}
