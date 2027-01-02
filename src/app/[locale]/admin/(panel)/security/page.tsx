import { getTranslations } from "next-intl/server";
import { requireAdmin } from "@/modules/auth/session";
import { Passkeys } from "@/modules/auth/ui/passkeys";
import { ReadyGate } from "@/shared/ui/ready-gate";

export const instant = false;

export async function generateMetadata() {
  const t = await getTranslations("admin.security");
  return { title: t("title") };
}

export default async function SecurityPage() {
  await requireAdmin();
  const t = await getTranslations("admin.security");

  return (
    <>
      <h1 className="font-serif text-[40px] leading-tight font-semibold tracking-[-0.02em]">
        {t("title")}
      </h1>
      <p className="mt-4 font-serif text-xl text-muted">{t("text")}</p>
      <ReadyGate>
        <Passkeys />
      </ReadyGate>
    </>
  );
}
