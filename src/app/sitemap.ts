import type { MetadataRoute } from "next";
import { getAddresses, getUsedTags } from "@/modules/posts/service";
import { type Locale, locales } from "@/shared/i18n/locales";
import { absoluteUrl } from "@/shared/seo";

type Page = { locale: Locale; path: string; lastModified?: Date };

/** Bitta sahifaning barcha tillari bir-biriga havola qiladi. */
function translated(pages: Page[]): MetadataRoute.Sitemap {
  const languages = Object.fromEntries(
    pages.map(({ locale, path }) => [locale, absoluteUrl(path)]),
  );
  return pages.map(({ path, lastModified }) => ({
    url: absoluteUrl(path),
    lastModified,
    alternates: { languages },
  }));
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [addresses, ...tags] = await Promise.all([
    getAddresses(),
    ...locales.map(getUsedTags),
  ]);

  const posts = Map.groupBy(addresses, ({ postId }) => postId);
  const tagPages = Map.groupBy(
    locales.flatMap((locale, index) =>
      tags[index].map(({ slug }) => ({ locale, slug })),
    ),
    ({ slug }) => slug,
  );

  return [
    ...translated(locales.map((locale) => ({ locale, path: `/${locale}` }))),
    ...[...tagPages.values()].flatMap((group) =>
      translated(
        group.map(({ locale, slug }) => ({
          locale,
          path: `/${locale}/tags/${slug}`,
        })),
      ),
    ),
    ...[...posts.values()].flatMap((group) =>
      translated(
        group.map(({ locale, slug, modifiedAt }) => ({
          locale,
          path: `/${locale}/posts/${slug}`,
          lastModified: modifiedAt,
        })),
      ),
    ),
  ];
}
