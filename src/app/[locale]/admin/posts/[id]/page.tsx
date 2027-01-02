import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { requireAdmin } from "@/modules/auth/session";
import { PostEditor } from "@/modules/posts/editor/post-editor";
import { getEditorPost, getTags } from "@/modules/posts/service";
import { ReadyGate } from "@/shared/ui/ready-gate";

export const instant = false;

export async function generateMetadata() {
  const t = await getTranslations("admin.posts");
  return { title: t("title") };
}

export default async function EditPostPage({
  params,
}: PageProps<"/[locale]/admin/posts/[id]">) {
  await requireAdmin();
  const [{ id }, locale] = await Promise.all([params, getLocale()]);
  const [post, tags] = await Promise.all([
    getEditorPost(Number(id)),
    getTags(locale),
  ]);
  if (!post) notFound();

  return (
    <ReadyGate>
      <PostEditor key={post.id} post={post} tags={tags} />
    </ReadyGate>
  );
}
