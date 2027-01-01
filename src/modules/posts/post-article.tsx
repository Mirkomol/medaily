import { getLocale, getTranslations } from "next-intl/server";
import { formatDate } from "@/shared/i18n/format-date";
import { Link } from "@/shared/i18n/navigation";
import { absoluteUrl } from "@/shared/seo";
import { PostBody } from "./content/post-body";
import type { PostAddress, PublishedPost } from "./published-repository";

export async function PostArticle({ post }: { post: PublishedPost }) {
  const [locale, t, home] = await Promise.all([
    getLocale(),
    getTranslations("post"),
    getTranslations("home"),
  ]);
  const publisher = { "@type": "Organization", name: "medaily" };
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.excerpt,
    inLanguage: locale,
    datePublished: post.publishedAt.toISOString(),
    dateModified: post.modifiedAt.toISOString(),
    mainEntityOfPage: absoluteUrl(`/${locale}/posts/${post.slug}`),
    author: publisher,
    publisher,
  };

  return (
    <article>
      <script
        type="application/ld+json"
        // biome-ignore lint/security/noDangerouslySetInnerHtml: `<` belgisi almashtiriladi, teg yopilib ketmaydi
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <h1 className="font-serif text-[clamp(31px,6vw,54px)] leading-[1.1] font-semibold tracking-[-0.025em] text-balance wrap-break-word">
        {post.title}
      </h1>
      <div className="mt-6 mb-12 flex flex-wrap gap-x-5 gap-y-1 text-muted">
        <time dateTime={post.publishedAt.toISOString()}>
          {formatDate(post.publishedAt, locale)}
        </time>
        <span>{home("minutes", { minutes: post.minutes })}</span>
        {post.tag && (
          <Link
            href={`/tags/${post.tag.slug}`}
            className="underline underline-offset-3 hover:text-ink"
          >
            {post.tag.name}
          </Link>
        )}
        {post.languages
          .filter((language) => language.locale !== locale)
          .map((language) => (
            <TranslationLink key={language.locale} {...language} />
          ))}
      </div>
      <PostBody
        content={post.content}
        copyLabels={{ copy: t("copy"), copied: t("copied") }}
      />
    </article>
  );
}

/** "Читать на русском": yozuv öquvchi biladigan tilning özida chiqadi. */
async function TranslationLink({ locale, slug }: PostAddress) {
  const t = await getTranslations({ locale, namespace: "post" });
  return (
    <Link
      href={`/posts/${slug}`}
      locale={locale}
      lang={locale}
      hrefLang={locale}
      className="underline underline-offset-3 hover:text-ink"
    >
      {t("readHere")}
    </Link>
  );
}
