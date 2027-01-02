import { getTranslations } from "next-intl/server";
import { requireAdmin } from "@/modules/auth/session";
import { AdminPostList } from "@/modules/posts/admin-post-list";
import { NewPostButton } from "@/modules/posts/new-post-button";
import { ReadyGate } from "@/shared/ui/ready-gate";

export const instant = false;

export async function generateMetadata() {
  const t = await getTranslations("admin.posts");
  return { title: t("title") };
}

export default async function AdminPostsPage() {
  await requireAdmin();
  const t = await getTranslations("admin.posts");

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line pb-5">
        <h1 className="font-serif text-[40px] leading-tight font-semibold tracking-[-0.02em]">
          {t("title")}
        </h1>
        <ReadyGate>
          <NewPostButton />
        </ReadyGate>
      </div>
      <AdminPostList />
    </>
  );
}
