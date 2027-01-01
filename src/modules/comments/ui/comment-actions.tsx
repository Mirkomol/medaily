"use client";

import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { approveCommentAction, deleteCommentAction } from "../actions";

export function CommentActions({
  id,
  isPending,
}: {
  id: number;
  /** Izoh hali tasdiqlanmagan. */
  isPending: boolean;
}) {
  const t = useTranslations("admin.comments");
  const [isBusy, startTransition] = useTransition();
  const [failed, setFailed] = useState(false);

  const run = (action: typeof approveCommentAction) =>
    startTransition(async () => {
      const result = await action(id).catch(() => null);
      setFailed(!result?.ok);
    });

  return (
    <div className="mt-4 flex flex-wrap items-center gap-3">
      {isPending && (
        <button
          type="button"
          className="button-primary"
          disabled={isBusy}
          onClick={() => run(approveCommentAction)}
        >
          {t("approve")}
        </button>
      )}
      <button
        type="button"
        className="button"
        disabled={isBusy}
        onClick={() => {
          if (window.confirm(t("removeConfirm"))) run(deleteCommentAction);
        }}
      >
        {t("remove")}
      </button>
      <p role="alert" className="empty:hidden">
        {failed && t("failed")}
      </p>
    </div>
  );
}
