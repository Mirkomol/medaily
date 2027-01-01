import { redirect } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { getAdmin } from "@/modules/auth/session";
import { LoginForm } from "@/modules/auth/ui/login-form";
import { ReadyGate } from "@/shared/ui/ready-gate";

export const instant = false;

export async function generateMetadata() {
  const t = await getTranslations("admin.login");
  return { title: t("title") };
}

export default async function LoginPage() {
  const [admin, locale, t] = await Promise.all([
    getAdmin(),
    getLocale(),
    getTranslations("admin.login"),
  ]);
  if (admin) redirect(`/${locale}/admin`);

  return (
    <main
      id="content"
      tabIndex={-1}
      className="mx-auto max-w-sm px-6 pt-24 pb-18 outline-none"
    >
      <p className="font-serif text-[26px] font-semibold tracking-[-0.02em]">
        medaily
      </p>
      <h1 className="mt-10 font-serif text-[40px] leading-tight font-semibold tracking-[-0.02em]">
        {t("title")}
      </h1>
      <ReadyGate>
        <LoginForm />
      </ReadyGate>
    </main>
  );
}
