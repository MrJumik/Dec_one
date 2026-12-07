import { uk } from "date-fns/locale";
import type { Locale } from "date-fns";

/** date-fns locale aligned with next-intl; English remains the default. */
export function calendarDateLocale(locale: string): Locale | undefined {
  return locale === "uk" ? uk : undefined;
}
