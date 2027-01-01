import { notFound } from "next/navigation";
import * as rootParams from "next/root-params";
import { hasLocale } from "next-intl";
import { getRequestConfig } from "next-intl/server";
import { routing } from "./routing";

export default getRequestConfig(async ({ locale: requested }) => {
  // Route handler ichida root params ishlamaydi: u yerda til aniq beriladi.
  const locale = requested ?? (await rootParams.locale());
  if (!hasLocale(routing.locales, locale)) notFound();

  return {
    locale,
    messages: (await import(`../../../messages/${locale}.json`)).default,
    timeZone: "Asia/Tashkent",
  };
});
