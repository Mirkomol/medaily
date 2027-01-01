import { getTranslations } from "next-intl/server";
import { getAdmin } from "@/modules/auth/session";
import { Link } from "@/shared/i18n/navigation";
import { getPendingCount } from "../service";

/** Menyudagi havola: tasdiq kutayotgan izohlar soni bilan. */
export async function CommentsLink() {
  const t = await getTranslations("admin.nav");
  // Layout sahifadagi ruxsat tekshiruvini kutmaydi, shuning uchun bu yerda ham.
  const count = (await getAdmin()) ? await getPendingCount() : 0;
  return (
    <Link href="/admin/comments" className="py-2.5">
      {t("comments", { count })}
    </Link>
  );
}
