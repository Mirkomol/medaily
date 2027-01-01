import type { Metadata } from "next";
import { Literata, Onest } from "next/font/google";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getMessages, getTranslations } from "next-intl/server";
import { routing } from "@/shared/i18n/routing";
import { themeScript } from "@/shared/ui/theme";
import "../globals.css";

// `subsets` faqat oldindan yuklanadigan fayllarni belgilaydi: kirill harflari
// sahifada uchrasa, brauzer ularni özi yuklab oladi.
const literata = Literata({
  subsets: ["latin"],
  axes: ["opsz"],
  variable: "--font-literata",
});

const onest = Onest({
  subsets: ["latin"],
  variable: "--font-onest",
});

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("site");
  return {
    title: { default: "medaily", template: "%s | medaily" },
    description: t("description"),
  };
}

export default async function RootLayout({
  children,
}: LayoutProps<"/[locale]">) {
  const [locale, messages, t] = await Promise.all([
    getLocale(),
    getMessages(),
    getTranslations("site"),
  ]);

  return (
    <html
      lang={locale}
      className={`${literata.variable} ${onest.variable} antialiased`}
      suppressHydrationWarning
    >
      <head>
        {/* biome-ignore lint/security/noDangerouslySetInnerHtml: matn özgarmas, foydalanuvchi ma'lumoti qöshilmaydi */}
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <a
          href="#content"
          className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:bg-paper focus:px-4 focus:py-2"
        >
          {t("skipToContent")}
        </a>
        {/* Brauzerga faqat error.tsx uchun kerakli matnlar yuboriladi. */}
        <NextIntlClientProvider messages={{ error: messages.error }}>
          {children}
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
