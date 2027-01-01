import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getLocale } from "next-intl/server";
import { ViewBeacon } from "@/modules/analytics/ui/view-beacon";
import { CommentSection } from "@/modules/comments/ui/comment-section";
import { PostArticle } from "@/modules/posts/post-article";
import { getPost } from "@/modules/posts/service";
import { pageMetadata } from "@/shared/seo";

type Props = PageProps<"/[locale]/posts/[slug]">;

export const instant = false;

async function loadPost(params: Props["params"]) {
  const [{ slug }, locale] = await Promise.all([params, getLocale()]);
  return getPost(locale, slug);
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const [post, locale] = await Promise.all([loadPost(params), getLocale()]);
  if (!post) return {};
  const path = `/${locale}/posts/${post.slug}`;
  return pageMetadata({
    locale,
    path,
    title: post.title,
    description: post.excerpt,
    // Nusxa raqami: post yangilansa, rasm manzili ham özgaradi.
    image: `${path}/share.png?v=${post.revisionId}`,
    languages: Object.fromEntries(
      post.languages.map((item) => [
        item.locale,
        `/${item.locale}/posts/${item.slug}`,
      ]),
    ),
    article: {
      publishedTime: post.publishedAt.toISOString(),
      modifiedTime: post.modifiedAt.toISOString(),
      tags: post.tag ? [post.tag.name] : [],
    },
  });
}

export default async function PostPage({ params }: Props) {
  const post = await loadPost(params);
  // Odatda notanish manzilni `proxy` 404 bilan qaytaradi; bu zaxira tekshiruv.
  if (!post) notFound();
  return (
    <>
      <PostArticle post={post} />
      <CommentSection translationId={post.translationId} />
      <ViewBeacon translationId={post.translationId} />
    </>
  );
}
