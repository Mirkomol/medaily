import { hasLocale } from "next-intl";
import { getTranslations } from "next-intl/server";
import { buildRss } from "@/modules/posts/rss";
import { getPostPage } from "@/modules/posts/service";
import { routing } from "@/shared/i18n/routing";
import { absoluteUrl } from "@/shared/seo";

export async function GET(
  _request: Request,
  { params }: RouteContext<"/[locale]/rss.xml">,
) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) {
    return new Response(null, { status: 404 });
  }

  const { posts } = await getPostPage({ locale, page: 1 });
  const t = await getTranslations({ locale, namespace: "site" });
  const xml = buildRss({
    language: locale,
    description: t("description"),
    url: absoluteUrl(`/${locale}`),
    feedUrl: absoluteUrl(`/${locale}/rss.xml`),
    posts: posts.map((post) => ({
      ...post,
      url: absoluteUrl(`/${locale}/posts/${post.slug}`),
    })),
  });
  return new Response(xml, {
    headers: {
      "content-type": "application/rss+xml; charset=utf-8",
      "cache-control": "public, max-age=300",
    },
  });
}
