import { isLocalPostgresDriver } from "@/lib/local-db/driver";

/**
 * Server-only selection of the local persistence backend.
 *
 * `NEXT_PUBLIC_CANDIDATE_STORAGE_DRIVER=local-postgres` is the primary switch.
 * `LOCAL_DB_BACKEND=postgres` is a server-only alternative for deployments that
 * deliberately keep the public flag at `local-sqlite` while swapping storage.
 */
export type LocalDbBackend = "sqlite" | "postgres";

export function getLocalDbBackend(): LocalDbBackend {
  if (isLocalPostgresDriver()) return "postgres";

  return process.env.LOCAL_DB_BACKEND?.trim().toLowerCase() === "postgres"
    ? "postgres"
    : "sqlite";
}

export function isPostgresBackend(): boolean {
  return getLocalDbBackend() === "postgres";
}
