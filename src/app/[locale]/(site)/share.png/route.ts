import { hasLocale } from "next-intl";
import { getTranslations } from "next-intl/server";
import { drawShareImage } from "@/modules/posts/share-image";
import { routing } from "@/shared/i18n/routing";

export async function GET(
  _request: Request,
  { params }: RouteContext<"/[locale]/share.png">,
) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) {
    return new Response(null, { status: 404 });
  }
  const t = await getTranslations({ locale, namespace: "site" });
  const image = await drawShareImage({
    title: t("description"),
    notes: [],
    day: null,
    coverKey: null,
  });
  return new Response(new Uint8Array(image), {
    headers: {
      "content-type": "image/png",
      "cache-control": "public, max-age=86400",
    },
  });
}
