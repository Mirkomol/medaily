import type { Metadata } from "next";
import { io } from "next/cache";
import { getLocale, getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { PostFeed } from "@/modules/posts/post-feed";
import { PostFeedLoading } from "@/modules/posts/post-feed-loading";
import { locales } from "@/shared/i18n/locales";
import { pagePath, readPage } from "@/shared/page-number";
import { pageMetadata } from "@/shared/seo";

type Props = PageProps<"/[locale]">;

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

export default function HomePage({ searchParams }: Props) {
  return (
    <Suspense fallback={<PostFeedLoading />}>
      <Feed searchParams={searchParams} />
    </Suspense>
  );
}

async function Feed({ searchParams }: Pick<Props, "searchParams">) {
  return <PostFeed page={await readPage(searchParams)} />;
}
