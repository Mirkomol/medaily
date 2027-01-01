"use client";

import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { useRouter } from "@/shared/i18n/navigation";
import { createPostAction } from "./actions";

export function NewPostButton() {
  const t = useTranslations("admin.posts");
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [failed, setFailed] = useState(false);

  const create = () =>
    startTransition(async () => {
      const result = await createPostAction().catch(() => null);
      setFailed(!result?.ok);
      if (result?.ok) router.push(`/admin/posts/${result.id}`);
    });

  return (
    <div>
      <button
        type="button"
        className="button-primary"
        onClick={create}
        disabled={isPending}
      >
        {t("new")}
      </button>
      <p role="alert" className="mt-2 empty:hidden">
        {failed && t("createFailed")}
      </p>
    </div>
  );
}
