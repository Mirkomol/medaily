import { SiteFrame } from "@/shared/ui/site-frame";

export default function SiteLayout({ children }: LayoutProps<"/[locale]">) {
  return <SiteFrame hasLanguages>{children}</SiteFrame>;
}
