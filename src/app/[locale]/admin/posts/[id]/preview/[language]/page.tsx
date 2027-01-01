import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { requireAdmin } from "@/modules/auth/session";
import { PostBody } from "@/modules/posts/content/post-body";
import { getEditorPost } from "@/modules/posts/service";
import { Link } from "@/shared/i18n/navigation";

export const instant = false;

export async function generateMetadata() {
  const t = await getTranslations("admin.editor");
  return { title: t("preview") };
}

export default async function PreviewPage({
  params,
}: PageProps<"/[locale]/admin/posts/[id]/preview/[language]">) {
  await requireAdmin();
  const [{ id, language }, t, labels] = await Promise.all([
    params,
    getTranslations("admin.preview"),
    getTranslations("post"),
  ]);
  const post = await getEditorPost(Number(id));
  const translation = post?.translations.find(
    (item) => item.locale === language,
  );
  if (!translation) notFound();

  return (
    <div className="mx-auto max-w-[728px] px-6 pt-5 pb-18">
      <p className="flex flex-wrap items-center justify-between gap-x-6 border-b border-line pb-3 text-muted">
        {t("note")}
        <Link href={`/admin/posts/${id}`} className="py-2.5 text-accent">
          {t("back")}
        </Link>
      </p>
      <main
        id="content"
        tabIndex={-1}
        lang={translation.locale}
        className="mt-12 outline-none"
      >
        <h1 className="mb-8 font-serif text-[clamp(31px,5vw,48px)] leading-[1.12] font-semibold tracking-[-0.025em] text-balance">
          {translation.title}
        </h1>
        <PostBody
          content={translation.content}
          copyLabels={{ copy: labels("copy"), copied: labels("copied") }}
        />
      </main>
    </div>
  );
}
