const normalizeName = (value: string) => value.trim().toLowerCase();

export function isDuplicateName(
  name: string,
  existingNames: string[],
  excludeName?: string
): boolean {
  const normalized = normalizeName(name);
  if (!normalized) return false;

  const exclude = excludeName ? normalizeName(excludeName) : undefined;

  return existingNames.some((existing) => {
    const normalizedExisting = normalizeName(existing);
    if (exclude && normalizedExisting === exclude) return false;
    return normalizedExisting === normalized;
  });
}

export function isDuplicateEmail(
  email: string,
  existingEmails: string[],
  excludeEmail?: string
): boolean {
  const normalized = email.trim().toLowerCase();
  if (!normalized) return false;

  const exclude = excludeEmail?.trim().toLowerCase();

  return existingEmails.some((existing) => {
    const normalizedExisting = existing.trim().toLowerCase();
    if (exclude && normalizedExisting === exclude) return false;
    return normalizedExisting === normalized;
  });
}
