import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { mediaSrcSmall } from "@/modules/media/url";
import { formatDate } from "@/shared/i18n/format-date";
import { Link } from "@/shared/i18n/navigation";
import { activityDay } from "./activity";
import { ActivityStrip } from "./activity-strip";
import type { PostSummary, Tag } from "./published-repository";
import { getActivity, getPostPage, getUsedTags } from "./service";

/** Bosh sahifa va mavzu sahifasi: faollik chizig'i, mavzular, postlar. */
export async function PostFeed({ tag, page }: { tag?: Tag; page: number }) {
  const locale = await getLocale();
  const scope = { locale, tag: tag?.slug };
  const [{ posts, hasOlder }, activity, tags, t] = await Promise.all([
    getPostPage({ ...scope, page }),
    getActivity(scope),
    getUsedTags(locale),
    getTranslations("home"),
  ]);
  if (posts.length === 0 && page > 1) notFound();

  const path = tag ? `/tags/${tag.slug}` : "/";
  const feed = (
    <>
      {tags.length > 0 && <Topics tags={tags} active={tag?.slug} />}
      <h1
        className={
          tags.length > 0
            ? "sr-only"
            : "border-b border-line pb-3 font-semibold"
        }
      >
        {tag?.name ?? t("latest")}
      </h1>
      {posts.length === 0 ? (
        <div className="py-10 font-serif">
          <p className="text-[26px] leading-tight font-semibold">
            {t("emptyTitle")}
          </p>
          {!tag && (
            <p className="mt-2.5 text-lg text-muted">{t("emptyText")}</p>
          )}
        </div>
      ) : (
        <ul>
          {posts.map((post, index) => (
            <PostItem
              key={post.id}
              post={post}
              isLead={index === 0 && page === 1}
            />
          ))}
        </ul>
      )}
      <Pages path={path} page={page} hasOlder={hasOlder} />
    </>
  );

  if (activity.days.length === 0) return feed;
  return (
    <ActivityStrip
      activity={activity}
      label={t("activity", { count: activity.days.length })}
      today={t("today")}
    >
      {feed}
    </ActivityStrip>
  );
}

async function Topics({ tags, active }: { tags: Tag[]; active?: string }) {
  const t = await getTranslations("home");
  const items = [
    { href: "/", name: t("allTopics"), isActive: !active },
    ...tags.map(({ slug, name }) => ({
      href: `/tags/${slug}`,
      name,
      isActive: slug === active,
    })),
  ];

  return (
    <nav
      aria-label={t("topics")}
      className="flex flex-wrap gap-x-6 border-b border-line"
    >
      {items.map(({ href, name, isActive }) => (
        <Link
          key={href}
          href={href}
          aria-current={isActive ? "page" : undefined}
          className="flex min-h-11 items-center text-muted hover:text-ink aria-[current]:font-semibold aria-[current]:text-ink aria-[current]:shadow-[inset_0_-2px_var(--accent)]"
        >
          {name}
        </Link>
      ))}
    </nav>
  );
}

async function PostItem({
  post,
  isLead,
}: {
  post: PostSummary;
  isLead: boolean;
}) {
  const [locale, t] = await Promise.all([getLocale(), getTranslations("home")]);
  const href = `/posts/${post.slug}`;

  return (
    <li
      data-day={activityDay(post.publishedAt, new Date()) ?? undefined}
      className="border-b border-line py-8"
    >
      <article className="flex items-start gap-8">
        <div className="min-w-0 flex-1">
          <h2
            className={`font-serif leading-[1.2] font-semibold tracking-[-0.015em] text-balance wrap-break-word ${isLead ? "text-[clamp(30px,5vw,40px)]" : "text-[26px]"}`}
          >
            <Link href={href} className="hover:text-accent">
              {post.title}
            </Link>
          </h2>
          {post.excerpt && (
            <p className="mt-2.5 font-serif text-lg text-pretty wrap-break-word text-muted">
              {post.excerpt}
            </p>
          )}
          <div className="mt-3.5 flex flex-wrap gap-x-5 gap-y-1 text-[15px] text-muted">
            <time dateTime={post.publishedAt.toISOString()}>
              {formatDate(post.publishedAt, locale)}
            </time>
            <span>{t("minutes", { minutes: post.minutes })}</span>
            {post.tag && <span>{post.tag.name}</span>}
          </div>
        </div>
        {post.coverKey && (
          // Sarlavha ham shu yerga olib boradi, klaviaturada ikki marta uchramaydi.
          <Link
            href={href}
            tabIndex={-1}
            aria-hidden="true"
            className="flex-none max-[560px]:hidden"
          >
            {/* biome-ignore lint/performance/noImgElement: ölchamlar yuklash paytida tayyorlangan */}
            <img
              src={mediaSrcSmall(post.coverKey)}
              alt=""
              width={152}
              height={112}
              loading="lazy"
              className="h-28 w-38 bg-tint object-cover"
            />
          </Link>
        )}
      </article>
    </li>
  );
}

async function Pages({
  path,
  page,
  hasOlder,
}: {
  path: string;
  page: number;
  hasOlder: boolean;
}) {
  if (page === 1 && !hasOlder) return null;
  const t = await getTranslations("home");
  const link = (to: number) =>
    to === 1 ? path : { pathname: path, query: { page: to } };
  const style = "py-2.5 font-semibold text-accent underline underline-offset-4";

  return (
    <nav aria-label={t("pages")} className="mt-6 flex justify-between gap-6">
      {page > 1 && (
        <Link href={link(page - 1)} className={style}>
          {t("newer")}
        </Link>
      )}
      {hasOlder && (
        <Link href={link(page + 1)} className={`ml-auto ${style}`}>
          {t("older")}
        </Link>
      )}
    </nav>
  );
}
