import { getLocale, getTranslations } from "next-intl/server";
import { formatDate } from "@/shared/i18n/format-date";
import { ReadyGate } from "@/shared/ui/ready-gate";
import { getComments } from "../service";
import { CommentForm } from "./comment-form";

/** Post ostidagi izohlar va yangi izoh formasi. */
export async function CommentSection({
  translationId,
}: {
  translationId: number;
}) {
  const [comments, locale, t] = await Promise.all([
    getComments(translationId),
    getLocale(),
    getTranslations("comments"),
  ]);

  return (
    <section
      id="comments"
      aria-labelledby="comments-title"
      className="mt-20 border-t border-line pt-10"
    >
      <h2
        id="comments-title"
        className="font-serif text-[28px] leading-tight font-semibold tracking-[-0.015em]"
      >
        {t("title")}
      </h2>
      {comments.length === 0 ? (
        <p className="mt-4 text-muted">{t("empty")}</p>
      ) : (
        <ul className="mt-7 flex flex-col gap-7">
          {comments.map(({ id, name, text, createdAt }) => (
            <li key={id}>
              <div className="flex flex-wrap gap-x-4">
                <strong className="min-w-0 font-semibold wrap-anywhere">
                  {name}
                </strong>
                <time dateTime={createdAt.toISOString()} className="text-muted">
                  {formatDate(createdAt, locale)}
                </time>
              </div>
              <p className="mt-1.5 font-serif text-lg leading-[1.6] whitespace-pre-line wrap-anywhere">
                {text}
              </p>
            </li>
          ))}
        </ul>
      )}
      <ReadyGate>
        <CommentForm
          translationId={translationId}
          labels={{
            name: t("name"),
            text: t("text"),
            submit: t("submit"),
            sending: t("sending"),
            note: t("note"),
            sent: t("sent"),
            invalid: t("invalid"),
            tooMany: t("tooMany"),
            closed: t("closed"),
            failed: t("failed"),
          }}
        />
      </ReadyGate>
    </section>
  );
}
