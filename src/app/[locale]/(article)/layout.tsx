import { SiteFrame } from "@/shared/ui/site-frame";

export default function ArticleLayout({ children }: LayoutProps<"/[locale]">) {
  return <SiteFrame hasLanguages={false}>{children}</SiteFrame>;
}
