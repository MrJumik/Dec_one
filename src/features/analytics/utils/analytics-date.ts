const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const ISO_DATE_TIME =
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/;

/**
 * Accepts calendar dates and timezone-qualified ISO datetimes. Date-only values
 * are validated as real UTC dates so inputs like `2026-02-30` are rejected.
 */
export function isIsoDateValue(value: unknown): value is string {
  if (typeof value !== "string") return false;

  if (ISO_DATE.test(value)) {
    const parsed = new Date(`${value}T00:00:00.000Z`);
    return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
  }

  return ISO_DATE_TIME.test(value) && Number.isFinite(Date.parse(value));
}

/** Expands a date-only boundary to UTC-day bounds; datetime values are kept as-is. */
export function normalizeAnalyticsBoundary(
  value: string,
  side: "from" | "to"
): string {
  if (!ISO_DATE.test(value)) return value;
  return side === "from"
    ? `${value}T00:00:00.000Z`
    : `${value}T23:59:59.999Z`;
}
