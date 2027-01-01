import type { Metadata } from "next";
import { io } from "next/cache";
import { getLocale, getTranslations } from "next-intl/server";
import { PostFeed } from "@/modules/posts/post-feed";
import { locales } from "@/shared/i18n/locales";
import { pagePath, readPage } from "@/shared/page-number";
import { pageMetadata } from "@/shared/seo";

type Props = PageProps<"/[locale]">;

// Baza millisekundda javob beradi, shuning uchun sahifa töliq tayyor bölgach
// yuboriladi: `Suspense` bölsa, uzun matn yashirin kelib, skript bilan ochiladi.
export const instant = false;

export async function generateMetadata({
  searchParams,
}: Props): Promise<Metadata> {
  await io();
  const [locale, t, page] = await Promise.all([
    getLocale(),
    getTranslations(),
    readPage(searchParams),
  ]);
  return {
    ...pageMetadata({
      locale,
      path: pagePath(`/${locale}`, page),
      title: "medaily",
      description: t("site.description"),
      image: `/${locale}/share.png`,
      languages:
        page === 1
          ? {
              ...Object.fromEntries(locales.map((item) => [item, `/${item}`])),
              "x-default": "/",
            }
          : {},
    }),
    title: {
      absolute: page === 1 ? "medaily" : `medaily, ${t("home.page", { page })}`,
    },
  };
}

export default async function HomePage({ searchParams }: Props) {
  return <PostFeed page={await readPage(searchParams)} />;
}
