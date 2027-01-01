import { getLocale, getTranslations } from "next-intl/server";
import { formatDate } from "@/shared/i18n/format-date";
import { Link } from "@/shared/i18n/navigation";
import type { AdminPost } from "./repository";
import { getAdminPosts } from "./service";

export async function AdminPostList() {
  const [posts, locale, t, languages] = await Promise.all([
    getAdminPosts(),
    getLocale(),
    getTranslations("admin.posts"),
    getTranslations("admin.languages"),
  ]);
  const now = new Date();

  const describe = ({
    locale,
    publishedAt,
    changed,
  }: AdminPost["translations"][number]) => {
    const state = !publishedAt
      ? "draft"
      : publishedAt > now
        ? "scheduled"
        : "published";
    const note = changed ? `, ${t("changed")}` : "";
    return `${languages(locale)}: ${t(state)}${note}`;
  };

  if (posts.length === 0) {
    return <p className="py-10 font-serif text-xl">{t("empty")}</p>;
  }

  return (
    <ul>
      {posts.map(({ id, updatedAt, translations }) => {
        const shown =
          translations.find((item) => item.locale === locale && item.title) ??
          translations.find((item) => item.title);
        return (
          <li key={id} className="border-b border-line py-6">
            <h2 className="font-serif text-2xl leading-tight font-semibold tracking-[-0.015em]">
              <Link href={`/admin/posts/${id}`} className="hover:text-accent">
                {shown?.title ?? t("untitled")}
              </Link>
            </h2>
            <ul className="mt-2">
              {translations.map((item) => (
                <li key={item.locale}>{describe(item)}</li>
              ))}
            </ul>
            <p className="mt-2 text-[15px] text-muted">
              {t("updated", {
                date: formatDate(updatedAt, locale, { time: true }),
              })}
            </p>
          </li>
        );
      })}
    </ul>
  );
}
