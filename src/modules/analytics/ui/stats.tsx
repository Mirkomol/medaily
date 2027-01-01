import { getTranslations } from "next-intl/server";
import { PostTitleLink } from "@/modules/posts/post-title-link";
import { getPostTitles } from "@/modules/posts/service";
import { getStats, STATS_DAYS } from "../service";
import { DailyChart } from "./daily-chart";

export async function Stats() {
  const [{ days, posts }, t, languages] = await Promise.all([
    getStats(),
    getTranslations("admin.stats"),
    getTranslations("admin.languages"),
  ]);
  if (posts.length === 0) {
    return <p className="py-10 font-serif text-xl">{t("empty")}</p>;
  }
  const titles = await getPostTitles(posts.map((post) => post.translationId));
  const total = days.reduce((sum, { views }) => sum + views, 0);

  return (
    <div className="mt-8 flex flex-col gap-12">
      <section>
        <h2 className="mb-4 font-serif text-2xl font-semibold tracking-[-0.015em]">
          {t("total", { days: STATS_DAYS, count: total })}
        </h2>
        <DailyChart days={days} />
      </section>
      <table className="w-full tabular-nums">
        <thead>
          <tr className="border-b border-line text-left align-bottom">
            <th className="py-3 font-semibold">{t("post")}</th>
            <th className="py-3 pl-5 text-right font-semibold">
              {t("recent", { days: STATS_DAYS })}
            </th>
            <th className="py-3 pl-5 text-right font-semibold">
              {t("allTime")}
            </th>
          </tr>
        </thead>
        <tbody>
          {posts.map(({ translationId, recent, total }) => {
            const post = titles.get(translationId);
            if (!post) return null;
            return (
              <tr
                key={translationId}
                className="border-b border-line align-top"
              >
                <td className="py-3">
                  <div className="font-serif text-lg leading-snug">
                    <PostTitleLink post={post} />
                  </div>
                  <div className="text-[15px] text-muted">
                    {languages(post.locale)}
                  </div>
                </td>
                <td className="py-3 pl-5 text-right">{recent}</td>
                <td className="py-3 pl-5 text-right">{total}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className="text-[15px] text-muted">{t("note")}</p>
    </div>
  );
}
