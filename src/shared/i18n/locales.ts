export const locales = ["uz", "en", "ru"] as const;

export type Locale = (typeof locales)[number];

export const defaultLocale: Locale = "uz";

/** Til almashtirgichda körinadigan nomlar: har biri öz tilida. */
export const localeNames: Record<Locale, { short: string; full: string }> = {
  uz: { short: "Öz", full: "Özbekcha" },
  en: { short: "En", full: "English" },
  ru: { short: "Ру", full: "Русский" },
};
