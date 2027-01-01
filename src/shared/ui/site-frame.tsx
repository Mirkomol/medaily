import { getLocale } from "next-intl/server";
import type { ReactNode } from "react";
import { SiteHeader } from "./site-header";

export async function SiteFrame({
  hasLanguages,
  children,
}: {
  /** Post sahifasida yöq: u yerda tarjimaning öziga havola beriladi. */
  hasLanguages: boolean;
  children: ReactNode;
}) {
  const locale = await getLocale();

  return (
    <div className="mx-auto max-w-[728px] px-6 pt-5 pb-18">
      <SiteHeader hasLanguages={hasLanguages} />
      <main id="content" tabIndex={-1} className="mt-14 outline-none">
        {children}
      </main>
      <footer className="mt-8 text-[15px] text-muted">
        <a
          href={`/${locale}/rss.xml`}
          className="inline-block py-2.5 hover:text-ink"
        >
          RSS
        </a>
      </footer>
    </div>
  );
}
