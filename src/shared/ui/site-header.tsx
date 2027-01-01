import { getLocale, getTranslations } from "next-intl/server";
import { localeNames, locales } from "@/shared/i18n/locales";
import { Link } from "@/shared/i18n/navigation";
import { ThemeToggle } from "./theme-toggle";

export async function SiteHeader({ hasLanguages }: { hasLanguages: boolean }) {
  const [active, t] = await Promise.all([
    getLocale(),
    getTranslations("header"),
  ]);

  return (
    <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
      <Link
        href="/"
        className="font-serif text-[26px] leading-11 font-semibold tracking-[-0.02em]"
      >
        medaily
      </Link>
      <div className="flex items-center">
        <ThemeToggle label={t("toggleTheme")} />
        {hasLanguages && (
          <nav aria-label={t("language")} className="-mr-2 ml-1.5 flex">
            {locales.map((locale) => (
              <Link
                key={locale}
                href="/"
                locale={locale}
                lang={locale}
                hrefLang={locale}
                aria-label={localeNames[locale].full}
                aria-current={locale === active ? "true" : undefined}
                className="px-2 py-2.5 text-muted hover:text-ink aria-[current]:font-semibold aria-[current]:text-ink"
              >
                {localeNames[locale].short}
              </Link>
            ))}
          </nav>
        )}
      </div>
    </header>
  );
}
