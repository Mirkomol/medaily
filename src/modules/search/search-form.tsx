import { getLocale, getTranslations } from "next-intl/server";
import { MAX_QUERY_LENGTH } from "./query";

/** Oddiy GET forma: JavaScript'siz ishlaydi, natija manzilini ulashsa böladi. */
export async function SearchForm({ query }: { query: string }) {
  const [locale, t] = await Promise.all([
    getLocale(),
    getTranslations("search"),
  ]);

  return (
    <search>
      <form action={`/${locale}/search`} className="flex items-end gap-4">
        <label className="min-w-0 flex-1 text-[15px] text-muted">
          {t("label")}
          <input
            key={query}
            type="search"
            name="q"
            defaultValue={query}
            maxLength={MAX_QUERY_LENGTH}
            required
            enterKeyHint="search"
            // biome-ignore lint/a11y/noAutofocus: odam bu sahifaga faqat yozish uchun keladi
            autoFocus={!query}
            className="mt-1 block w-full appearance-none rounded-none border-b-2 border-accent bg-transparent py-2.5 font-serif text-2xl text-ink"
          />
        </label>
        <button type="submit" className="button-primary">
          {t("submit")}
        </button>
      </form>
    </search>
  );
}
