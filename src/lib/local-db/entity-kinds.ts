/**
 * Client-safe entity identifiers. Keep this module free of server-only imports
 * so browser services can reference the keys without pulling in node:sqlite.
 */
export type LocalEntityKind =
  | "users"
  | "positions"
  | "applications"
  | "pipelineConfigs"
  | "pipelineStages"
  | "settings"
  | "candidateFields"
  | "fieldRules"
  | "roles"
  | "candidates"
  | "departments";
