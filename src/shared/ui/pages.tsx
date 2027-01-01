import { getTranslations } from "next-intl/server";
import { Link } from "@/shared/i18n/navigation";

/** "Yangiroq" va "Eskiroq" havolalari. Bitta sahifa bölsa, chiqmaydi. */
export async function Pages({
  path,
  query,
  page,
  hasOlder,
  labels = "home",
}: {
  path: string;
  query?: Record<string, string>;
  page: number;
  hasOlder: boolean;
  /** Tugma yozuvlari: qidiruvda tartib sana böyicha emas. */
  labels?: "home" | "search";
}) {
  if (page === 1 && !hasOlder) return null;
  const [t, label] = await Promise.all([
    getTranslations("home"),
    getTranslations(labels),
  ]);
  const link = (to: number) => ({
    pathname: path,
    query: to === 1 ? query : { ...query, page: to },
  });
  const style = "py-2.5 font-semibold text-accent underline underline-offset-4";

  return (
    <nav aria-label={t("pages")} className="mt-6 flex justify-between gap-6">
      {page > 1 && (
        <Link href={link(page - 1)} className={style}>
          {label("newer")}
        </Link>
      )}
      {hasOlder && (
        <Link href={link(page + 1)} className={`ml-auto ${style}`}>
          {label("older")}
        </Link>
      )}
    </nav>
  );
}
