const MAX_AVATAR_URL_LENGTH = 2048;
const MAX_AVATAR_BYTES = 2 * 1024 * 1024;
const AVATAR_DATA_URL_PATTERN =
  /^data:(image\/(?:png|jpeg|webp|gif));base64,([A-Za-z0-9+/]+={0,2})$/i;

/**
 * Returns a normalized http(s) avatar URL, or null for unsafe/malformed values.
 * Candidate avatars are rendered as image sources, so non-http(s) schemes are
 * rejected before the value reaches the UI.
 */
export function getSafeAvatarUrl(value: unknown): string | null {
  if (typeof value !== "string") return null;

  const trimmed = value.trim();
  if (!trimmed || trimmed.length > MAX_AVATAR_URL_LENGTH) return null;
  if (!/^https?:\/\//i.test(trimmed)) return null;

  try {
    const url = new URL(trimmed);
    return url.protocol === "https:" || url.protocol === "http:" ? url.href : null;
  } catch {
    return null;
  }
}

/**
 * Validates a downloaded image stored directly on the candidate. This is the
 * preferred avatar source because source-profile CDN links can expire.
 */
export function getSafeAvatarDataUrl(value: unknown): string | null {
  if (typeof value !== "string") return null;

  const trimmed = value.trim();
  if (!trimmed || trimmed.length > Math.ceil(MAX_AVATAR_BYTES / 3) * 4 + 64) return null;

  const match = AVATAR_DATA_URL_PATTERN.exec(trimmed);
  const base64 = match?.[2];
  if (!match || !base64) return null;

  const padding = base64.endsWith("==") ? 2 : base64.endsWith("=") ? 1 : 0;
  const byteLength = Math.floor((base64.length * 3) / 4) - padding;
  if (byteLength <= 0 || byteLength > MAX_AVATAR_BYTES) return null;

  return `data:${match[1]};base64,${base64}`;
}
