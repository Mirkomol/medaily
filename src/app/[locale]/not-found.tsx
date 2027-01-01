import { getTranslations } from "next-intl/server";
import { Link } from "@/shared/i18n/navigation";

export default async function NotFound() {
  const t = await getTranslations("notFound");

  return (
    <div className="font-serif">
      <h1 className="text-[40px] leading-tight font-semibold tracking-[-0.02em] text-balance">
        {t("title")}
      </h1>
      <p className="mt-4 text-xl text-muted">{t("text")}</p>
      <Link
        href="/"
        className="mt-6 inline-block py-2.5 font-sans font-semibold text-accent underline underline-offset-4"
      >
        {t("home")}
      </Link>
    </div>
  );
}
