/** Returns a normalized http(s) profile URL, or null for unsafe/malformed values. */
export function getSafeProfileUrl(value: string | null | undefined): string | null {
  const trimmed = value?.trim() ?? "";
  if (!/^https?:\/\//i.test(trimmed)) return null;

  try {
    return new URL(trimmed).href;
  } catch {
    return null;
  }
}

/** Compact label for a source profile link, e.g. `linkedin.com/in/name`. */
export function getProfileUrlLabel(value: string | null | undefined): string | null {
  const safeUrl = getSafeProfileUrl(value);
  if (safeUrl === null) return null;

  const parsed = new URL(safeUrl);
  const host = parsed.hostname.replace(/^www\./, "");
  const path = parsed.pathname === "/" ? "" : parsed.pathname.replace(/\/$/, "");
  return `${host}${path}`;
}
