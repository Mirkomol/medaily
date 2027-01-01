import type { Metadata } from "next";
import { NextIntlClientProvider } from "next-intl";
import { getMessages, getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { ReadyGate } from "@/shared/ui/ready-gate";

export const metadata: Metadata = { robots: { index: false, follow: false } };

/** Har bir sahifa ruxsatni `requireAdmin` bilan özi tekshiradi. */
export default async function AdminLayout({
  children,
}: LayoutProps<"/[locale]/admin">) {
  const [{ admin, error }, t] = await Promise.all([
    getMessages(),
    getTranslations("admin"),
  ]);

  return (
    <NextIntlClientProvider messages={{ admin, error }}>
      <Suspense fallback={<p className="p-6 text-muted">{t("loading")}</p>}>
        <ReadyGate>{children}</ReadyGate>
      </Suspense>
    </NextIntlClientProvider>
  );
}
