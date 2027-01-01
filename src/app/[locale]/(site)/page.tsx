import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { PostList } from "@/modules/posts/post-list";

export default async function HomePage() {
  const t = await getTranslations("home");

  return (
    <>
      <h1 className="border-b border-line pb-3 font-semibold">{t("latest")}</h1>
      <Suspense fallback={<p className="py-8 text-muted">{t("loading")}</p>}>
        <PostList />
      </Suspense>
    </>
  );
}
