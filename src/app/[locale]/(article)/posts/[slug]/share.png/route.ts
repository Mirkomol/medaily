import { hasLocale } from "next-intl";
import { getPost } from "@/modules/posts/service";
import { drawShareImage } from "@/modules/posts/share-image";
import { formatDate, monthDay } from "@/shared/i18n/format-date";
import { routing } from "@/shared/i18n/routing";

export async function GET(
  request: Request,
  { params }: RouteContext<"/[locale]/posts/[slug]/share.png">,
) {
  const { locale, slug } = await params;
  const post = hasLocale(routing.locales, locale)
    ? await getPost(locale, slug)
    : null;
  if (!post || !hasLocale(routing.locales, locale)) {
    return new Response(null, { status: 404 });
  }

  const image = await drawShareImage({
    title: post.title,
    notes: [
      formatDate(post.publishedAt, locale),
      ...(post.tag ? [post.tag.name] : []),
    ],
    day: monthDay(post.publishedAt),
    coverKey: post.coverKey,
  });
  const version = new URL(request.url).searchParams.get("v");
  return new Response(new Uint8Array(image), {
    headers: {
      "content-type": "image/png",
      // Muqova va mavzu nusxa raqamisiz özgaradi, shuning uchun muddat bir kun.
      "cache-control":
        version === String(post.revisionId)
          ? "public, max-age=86400"
          : "no-cache",
    },
  });
}
