import { SiteHeader } from "@/shared/ui/site-header";

export default function SiteLayout({ children }: LayoutProps<"/[locale]">) {
  return (
    <div className="mx-auto max-w-[728px] px-6 pt-5 pb-18">
      <SiteHeader />
      <main id="content" tabIndex={-1} className="mt-14 outline-none">
        {children}
      </main>
    </div>
  );
}
