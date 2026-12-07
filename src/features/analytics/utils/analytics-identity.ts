function normalizeIdentity(value: string): string {
  return value.trim().replace(/\s+/g, " ").toLocaleLowerCase("uk");
}

/** Maps canonical IDs and display names to canonical user IDs. */
export function buildUserAliasMap(
  users: readonly { id: string; fullName: string }[]
): Map<string, string> {
  const aliases = new Map<string, string>();

  for (const user of users) {
    const id = user.id.trim();
    if (id) aliases.set(normalizeIdentity(id), id);
  }

  for (const user of users) {
    const id = user.id.trim();
    const name = user.fullName.trim();
    if (!id || !name) continue;
    const key = normalizeIdentity(name);
    if (!aliases.has(key)) aliases.set(key, id);
  }

  return aliases;
}

export function resolveCanonicalUserId(
  value: string | null | undefined,
  aliases?: ReadonlyMap<string, string>
): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  return aliases?.get(normalizeIdentity(trimmed)) ?? aliases?.get(trimmed) ?? trimmed;
}
