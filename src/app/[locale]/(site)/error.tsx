"use client";

import { useTranslations } from "next-intl";

type Props = { error: Error & { digest?: string }; retry: () => void };

export default function ErrorPage({ retry }: Props) {
  const t = useTranslations("error");

  return (
    <div className="font-serif">
      <h1 className="text-[40px] leading-tight font-semibold tracking-[-0.02em] text-balance">
        {t("title")}
      </h1>
      <p className="mt-4 text-xl text-muted">{t("text")}</p>
      <button
        type="button"
        onClick={retry}
        className="mt-6 min-h-11 cursor-pointer rounded bg-accent px-5 font-sans font-semibold text-paper"
      >
        {t("retry")}
      </button>
    </div>
  );
}
