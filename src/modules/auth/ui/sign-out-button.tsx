"use client";

import { useLocale, useTranslations } from "next-intl";
import { authClient } from "../client";

export function SignOutButton() {
  const t = useTranslations("admin.nav");
  const locale = useLocale();

  async function signOut() {
    await authClient.signOut();
    window.location.assign(`/${locale}/admin/login`);
  }

  return (
    <button type="button" onClick={signOut} className="cursor-pointer py-2.5">
      {t("signOut")}
    </button>
  );
}
