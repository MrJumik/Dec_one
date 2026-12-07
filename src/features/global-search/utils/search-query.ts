function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function normalizeQuery(query: string): string {
  return query.trim().toLowerCase();
}

function getQueryTokens(query: string): string[] {
  return normalizeQuery(query).split(/\s+/).filter(Boolean);
}

function getSearchHaystack(item: {
  title: string;
  subtitle: string;
  keywords?: string[];
}): string {
  return [item.title, item.subtitle, ...(item.keywords ?? [])].join(" ").toLowerCase();
}

function matchesQuery(
  item: { title: string; subtitle: string; keywords?: string[] },
  query: string
): boolean {
  const tokens = getQueryTokens(query);
  if (tokens.length === 0) return true;

  const haystack = getSearchHaystack(item);
  return tokens.every((token) => haystack.includes(token));
}

function filterSearchResults<T extends { title: string; subtitle: string; keywords?: string[] }>(
  items: T[],
  query: string
): T[] {
  const tokens = getQueryTokens(query);
  if (tokens.length === 0) return [];

  return items.filter((item) => matchesQuery(item, query));
}

export { escapeRegExp, filterSearchResults, getQueryTokens, matchesQuery, normalizeQuery };
