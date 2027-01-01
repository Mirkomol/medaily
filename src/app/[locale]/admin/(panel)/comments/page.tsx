import { getTranslations } from "next-intl/server";
import { requireAdmin } from "@/modules/auth/session";
import { AdminCommentList } from "@/modules/comments/ui/admin-comment-list";
import { readPage } from "@/shared/page-number";
import { ReadyGate } from "@/shared/ui/ready-gate";

export const instant = false;

export async function generateMetadata() {
  const t = await getTranslations("admin.comments");
  return { title: t("title") };
}

export default async function AdminCommentsPage({
  searchParams,
}: PageProps<"/[locale]/admin/comments">) {
  await requireAdmin();
  const [t, page] = await Promise.all([
    getTranslations("admin.comments"),
    readPage(searchParams),
  ]);

  return (
    <>
      <h1 className="font-serif text-[40px] leading-tight font-semibold tracking-[-0.02em]">
        {t("title")}
      </h1>
      <ReadyGate>
        <AdminCommentList page={page} />
      </ReadyGate>
    </>
  );
}
