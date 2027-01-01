import { Link } from "@/shared/i18n/navigation";
import type { PostTitle } from "./repository";

/** Admin röyxatlarida: post saytda ochiq bölsa, havola, aks holda matn. */
export function PostTitleLink({ post }: { post: PostTitle }) {
  if (!post.isOpen) {
    return (
      <span lang={post.locale} className="wrap-anywhere">
        {post.title}
      </span>
    );
  }
  return (
    <Link
      href={`/posts/${post.slug}`}
      locale={post.locale}
      lang={post.locale}
      className="underline underline-offset-3 wrap-anywhere hover:text-accent"
    >
      {post.title}
    </Link>
  );
}
