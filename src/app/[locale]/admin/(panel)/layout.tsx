import { getTranslations } from "next-intl/server";
import { SignOutButton } from "@/modules/auth/ui/sign-out-button";
import { CommentsLink } from "@/modules/comments/ui/comments-link";
import { Link } from "@/shared/i18n/navigation";
import { ReadyGate } from "@/shared/ui/ready-gate";
import { ThemeToggle } from "@/shared/ui/theme-toggle";

export default async function PanelLayout({
  children,
}: LayoutProps<"/[locale]/admin">) {
  const [t, header] = await Promise.all([
    getTranslations("admin.nav"),
    getTranslations("header"),
  ]);

  return (
    <div className="mx-auto max-w-[728px] px-6 pt-5 pb-18">
      <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1">
        <Link
          href="/"
          className="font-serif text-[26px] leading-11 font-semibold tracking-[-0.02em]"
        >
          medaily
        </Link>
        <nav
          aria-label={t("label")}
          className="flex flex-wrap items-center gap-x-5"
        >
          <Link href="/admin" className="py-2.5">
            {t("posts")}
          </Link>
          <CommentsLink />
          <Link href="/admin/stats" className="py-2.5">
            {t("stats")}
          </Link>
          <Link href="/admin/security" className="py-2.5">
            {t("security")}
          </Link>
          <ReadyGate>
            <SignOutButton />
            <ThemeToggle label={header("toggleTheme")} />
          </ReadyGate>
        </nav>
      </header>
      <main id="content" tabIndex={-1} className="mt-12 outline-none">
        {children}
      </main>
    </div>
  );
}
