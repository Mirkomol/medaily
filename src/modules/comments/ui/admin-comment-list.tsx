import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { PostTitleLink } from "@/modules/posts/post-title-link";
import { getPostTitles } from "@/modules/posts/service";
import { formatDate } from "@/shared/i18n/format-date";
import { Pages } from "@/shared/ui/pages";
import type { Comment } from "../repository";
import { getAdminComments } from "../service";
import { CommentActions } from "./comment-actions";

export async function AdminCommentList({ page }: { page: number }) {
  const [{ pending, approved, hasOlder }, t] = await Promise.all([
    getAdminComments(page),
    getTranslations("admin.comments"),
  ]);
  if (page > 1 && approved.length === 0) notFound();
  const posts = await getPostTitles([
    ...new Set([...pending, ...approved].map((item) => item.translationId)),
  ]);

  const list = (comments: Comment[]) => (
    <ul>
      {comments.map((comment) => (
        <CommentItem
          key={comment.id}
          comment={comment}
          post={posts.get(comment.translationId)}
        />
      ))}
    </ul>
  );
  const heading = "border-b border-line pb-3 font-semibold";

  return (
    <div className="mt-8 flex flex-col gap-12">
      {page === 1 && (
        <section aria-labelledby="pending">
          <h2 id="pending" className={heading}>
            {t("pending")}
          </h2>
          {pending.length === 0 ? (
            <p className="py-6 text-muted">{t("noPending")}</p>
          ) : (
            list(pending)
          )}
        </section>
      )}
      {approved.length > 0 && (
        <section aria-labelledby="approved">
          <h2 id="approved" className={heading}>
            {t("approved")}
          </h2>
          {list(approved)}
          <Pages path="/admin/comments" page={page} hasOlder={hasOlder} />
        </section>
      )}
    </div>
  );
}

type PostTitles = Awaited<ReturnType<typeof getPostTitles>>;

async function CommentItem({
  comment: { id, name, text, createdAt, approvedAt },
  post,
}: {
  comment: Comment;
  post: ReturnType<PostTitles["get"]>;
}) {
  const locale = await getLocale();

  return (
    <li className="border-b border-line py-6">
      <article>
        <div className="flex flex-wrap gap-x-4">
          <h3 className="min-w-0 font-semibold wrap-anywhere">{name}</h3>
          <time dateTime={createdAt.toISOString()} className="text-muted">
            {formatDate(createdAt, locale, { time: true })}
          </time>
        </div>
        <p className="mt-1.5 font-serif text-lg leading-[1.6] whitespace-pre-line wrap-anywhere">
          {text}
        </p>
        {post && (
          <p className="mt-2 text-[15px] text-muted">
            <PostTitleLink post={post} />
          </p>
        )}
        <CommentActions id={id} isPending={!approvedAt} />
      </article>
    </li>
  );
}
