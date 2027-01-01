import { getLocale, getTranslations } from "next-intl/server";
import { Pages } from "@/shared/ui/pages";
import { PostItem } from "./post-feed";
import { searchPosts } from "./service";

export async function SearchResults({
  query,
  page,
}: {
  query: string;
  page: number;
}) {
  const [locale, t] = await Promise.all([
    getLocale(),
    getTranslations("search"),
  ]);
  const { posts, total, hasOlder } = await searchPosts({ locale, query, page });

  return (
    <section className="mt-10" aria-labelledby="results">
      <h2 id="results" className="border-b border-line pb-3 font-semibold">
        {t("found", { count: total })}
      </h2>
      {total === 0 && (
        <p className="py-8 font-serif text-lg text-muted">{t("advice")}</p>
      )}
      <ul>
        {posts.map((post) => (
          <PostItem key={post.id} post={post} isLead={false} />
        ))}
      </ul>
      <Pages
        path="/search"
        query={{ q: query }}
        page={page}
        hasOlder={hasOlder}
        labels="search"
      />
    </section>
  );
}
