/**
 * Presentation Mode — the ATS runs entirely on local demo data.
 * No Supabase, Google Sheets, or external APIs are required.
 *
 * Set NEXT_PUBLIC_PRESENTATION_MODE=false only when moving to production integrations.
 */
export function isPresentationMode(): boolean {
  return (
    process.env.NEXT_PUBLIC_PRESENTATION_MODE !== "false" &&
    process.env.NEXT_PUBLIC_DEMO_MODE !== "false"
  );
}

/** @deprecated Use isPresentationMode */
export function isDemoMode(): boolean {
  return isPresentationMode();
}

export function isDataQueryEnabled(): boolean {
  return (
    isPresentationMode() ||
    process.env.NEXT_PUBLIC_CANDIDATE_STORAGE_DRIVER === "local-sqlite" ||
    process.env.NEXT_PUBLIC_CANDIDATE_STORAGE_DRIVER === "local-postgres"
  );
}

export function shouldBypassExternalServices(): boolean {
  return isPresentationMode();
}
