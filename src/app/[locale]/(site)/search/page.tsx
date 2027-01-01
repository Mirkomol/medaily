import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { SearchResults } from "@/modules/posts/search-results";
import { readQuery } from "@/modules/search/query";
import { SearchForm } from "@/modules/search/search-form";
import { readPage } from "@/shared/page-number";

type Props = PageProps<"/[locale]/search">;

export const instant = false;

export async function generateMetadata({
  searchParams,
}: Props): Promise<Metadata> {
  const [query, t] = await Promise.all([
    readQuery(searchParams),
    getTranslations("search"),
  ]);
  return {
    title: query ? `${query}, ${t("title")}` : t("title"),
    // Cheksiz köp sörov sahifalari qidiruv tizimlariga tushmaydi.
    robots: { index: false, follow: true },
  };
}

export default async function SearchPage({ searchParams }: Props) {
  const [query, page, t] = await Promise.all([
    readQuery(searchParams),
    readPage(searchParams),
    getTranslations("search"),
  ]);

  return (
    <>
      <h1 className="sr-only">{t("title")}</h1>
      <SearchForm query={query} />
      {query && <SearchResults query={query} page={page} />}
    </>
  );
}
