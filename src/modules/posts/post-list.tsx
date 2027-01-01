import { getFormatter, getLocale, getTranslations } from "next-intl/server";
import { getLatestPosts } from "./service";

export async function PostList() {
  const locale = await getLocale();
  const [posts, t, format] = await Promise.all([
    getLatestPosts(locale),
    getTranslations("home"),
    getFormatter(),
  ]);

  if (posts.length === 0) {
    return (
      <div className="py-10 font-serif">
        <p className="text-[26px] leading-tight font-semibold">
          {t("emptyTitle")}
        </p>
        <p className="mt-2.5 text-lg text-muted">{t("emptyText")}</p>
      </div>
    );
  }

  return (
    <ul>
      {posts.map((post) => (
        <li key={post.id} className="border-b border-line py-8">
          <article>
            <h2 className="font-serif text-[26px] leading-tight font-semibold tracking-[-0.015em] text-balance">
              {post.title}
            </h2>
            <p className="mt-2.5 font-serif text-lg text-pretty text-muted">
              {post.excerpt}
            </p>
            <time
              dateTime={post.publishedAt.toISOString()}
              className="mt-3.5 block text-[15px] text-muted"
            >
              {format.dateTime(post.publishedAt, { dateStyle: "long" })}
            </time>
          </article>
        </li>
      ))}
    </ul>
  );
}
