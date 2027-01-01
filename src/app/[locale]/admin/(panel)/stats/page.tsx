import { getTranslations } from "next-intl/server";
import { Stats } from "@/modules/analytics/ui/stats";
import { requireAdmin } from "@/modules/auth/session";

export const instant = false;

export async function generateMetadata() {
  const t = await getTranslations("admin.stats");
  return { title: t("title") };
}

export default async function StatsPage() {
  await requireAdmin();
  const t = await getTranslations("admin.stats");

  return (
    <>
      <h1 className="font-serif text-[40px] leading-tight font-semibold tracking-[-0.02em]">
        {t("title")}
      </h1>
      <Stats />
    </>
  );
}
