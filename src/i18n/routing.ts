import { defineRouting } from "next-intl/routing";

export const locales = ["uk", "en"] as const;
export type AppLocale = (typeof locales)[number];

export const defaultLocale: AppLocale = "uk";

export const routing = defineRouting({
  locales,
  defaultLocale,
  localePrefix: "never",
});
