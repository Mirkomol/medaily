import { type NextRequest, NextResponse } from "next/server";
import { hasLocale } from "next-intl";
import createMiddleware from "next-intl/middleware";
import { findTag, resolveSlug } from "./modules/posts/published-repository";
import { readEnv } from "./shared/config/env";
import { getDatabase } from "./shared/db/client";
import { routing } from "./shared/i18n/routing";

const handleLanguage = createMiddleware(routing);

/**
 * Sahifa 200 bilan oqim bölib ketadi va keyin status özgarmaydi. Shuning uchun
 * notanish manzil (404) va köchgan post (308) undan oldin, shu yerda aniqlanadi.
 */
export default function proxy(request: NextRequest) {
  // Sayt bitta manzilda turadi: `www` bilan yozilgani asosiysiga ötadi.
  const site = new URL(readEnv().SITE_URL);
  if (request.headers.get("host") === `www.${site.host}`) {
    site.pathname = request.nextUrl.pathname;
    site.search = request.nextUrl.search;
    return NextResponse.redirect(site, 308);
  }

  const [, locale, section, slug, ...rest] =
    request.nextUrl.pathname.split("/");
  const isContent = section === "posts" || section === "tags";
  if (
    !hasLocale(routing.locales, locale) ||
    !isContent ||
    !slug ||
    rest.length > 0
  ) {
    return handleLanguage(request);
  }

  // Buzuq `%` ketma-ketligini Next.js 500 bilan qaytaradi.
  if (!isDecodable(slug)) return new NextResponse(null, { status: 404 });

  const url = request.nextUrl.clone();
  const address = { locale, slug };
  const found =
    section === "tags"
      ? findTag(getDatabase(), address) && { slug, moved: false }
      : resolveSlug(getDatabase(), { ...address, now: new Date() });

  if (!found) {
    url.pathname = `/${locale}/404/404`;
    return NextResponse.rewrite(url);
  }
  if (found.moved) {
    url.pathname = `/${locale}/posts/${found.slug}`;
    return NextResponse.redirect(url, 308);
  }
  return handleLanguage(request);
}

function isDecodable(text: string) {
  try {
    decodeURIComponent(text);
    return true;
  } catch {
    return false;
  }
}

export const config = {
  // API, Next.js ichki yöllari va nuqtali fayl nomlaridan tashqari hammasi.
  matcher: "/((?!api|_next|.*\\..*).*)",
};
