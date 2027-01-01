import type { Metadata } from "next";
import { readEnv } from "./config/env";
import type { Locale } from "./i18n/locales";

/**
 * Manzil ishga tushirilgan paytdagi SITE_URL'dan olinadi. Chaqiruvchi avval
 * `io()` kutadi, aks holda build paytidagi manzil sahifaga yozilib qoladi.
 */
export const absoluteUrl = (path: string) =>
  new URL(path, readEnv().SITE_URL).href;

export const SHARE_SIZE = { width: 1200, height: 630 };

type PageSeo = {
  locale: Locale;
  path: string;
  title: string;
  description: string;
  image: string;
  /** Shu sahifaning boshqa tillardagi manzillari, joriysi ham. */
  languages: Partial<Record<Locale | "x-default", string>>;
  article?: { publishedTime: string; modifiedTime: string; tags: string[] };
};

export function pageMetadata(page: PageSeo): Metadata {
  const { locale, title, description, article } = page;
  const url = absoluteUrl(page.path);
  const shared = {
    siteName: "medaily",
    locale,
    url,
    title,
    description,
    images: [{ url: absoluteUrl(page.image), alt: title, ...SHARE_SIZE }],
  };

  return {
    title,
    description,
    alternates: {
      canonical: url,
      languages: Object.fromEntries(
        Object.entries(page.languages).map(([language, path]) => [
          language,
          absoluteUrl(path),
        ]),
      ),
      types: { "application/rss+xml": absoluteUrl(`/${locale}/rss.xml`) },
    },
    openGraph: article
      ? { ...shared, type: "article", ...article }
      : { ...shared, type: "website" },
    twitter: { card: "summary_large_image" },
  };
}
