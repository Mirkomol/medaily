import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { PostFeed } from "@/modules/posts/post-feed";
import { PostFeedLoading } from "@/modules/posts/post-feed-loading";
import { getTag } from "@/modules/posts/service";
import { locales } from "@/shared/i18n/locales";
import { pagePath, readPage } from "@/shared/page-number";
import { pageMetadata } from "@/shared/seo";

type Props = PageProps<"/[locale]/tags/[slug]">;

export async function generateMetadata({
  params,
  searchParams,
}: Props): Promise<Metadata> {
  const [{ slug }, locale, page, t] = await Promise.all([
    params,
    getLocale(),
    readPage(searchParams),
    getTranslations(),
  ]);
  const tag = await getTag(locale, slug);
  if (!tag) return {};
  return pageMetadata({
    locale,
    path: pagePath(`/${locale}/tags/${slug}`, page),
    title: page === 1 ? tag.name : `${tag.name}, ${t("home.page", { page })}`,
    description: t("site.description"),
    image: `/${locale}/share.png`,
    languages:
      page === 1
        ? Object.fromEntries(
            locales.map((item) => [item, `/${item}/tags/${slug}`]),
          )
        : {},
  });
}

export default function TagPage(props: Props) {
  return (
    <Suspense fallback={<PostFeedLoading />}>
      <Feed {...props} />
    </Suspense>
  );
}

async function Feed({ params, searchParams }: Props) {
  const [{ slug }, locale, page] = await Promise.all([
    params,
    getLocale(),
    readPage(searchParams),
  ]);
  const tag = await getTag(locale, slug);
  if (!tag) notFound();
  return <PostFeed tag={tag} page={page} />;
}
