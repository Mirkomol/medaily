import { defineRouting } from "next-intl/routing";
import { defaultLocale, locales } from "./locales";

export const routing = defineRouting({
  locales,
  defaultLocale,
  // Postning havolasi har tilda boshqa: `hreflang`ni har bir sahifa özi yozadi.
  alternateLinks: false,
});
