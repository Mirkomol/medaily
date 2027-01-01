import { getTranslations } from "next-intl/server";

/** Balandligi ekrandan kam emas: postlar kelganda sahifa osti sakramaydi. */
export async function PostFeedLoading() {
  const t = await getTranslations("home");
  return <p className="min-h-dvh text-muted">{t("loading")}</p>;
}
