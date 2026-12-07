/** Server-side query options shared by the PostgreSQL candidate store and its public repository wrapper. */
export interface GetAllCandidatesOptions {
  includeArchived?: boolean;
  search?: string;
  baseId?: string;
  keywords?: string;
  /** Server-side access boundary. `null`/undefined means unrestricted. */
  allowedBaseIds?: string[] | null;
}
