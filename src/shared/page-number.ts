type SearchParams = Promise<Record<string, string | string[] | undefined>>;

/** `?page=2`. Notög'ri qiymat birinchi sahifa deb olinadi. */
export async function readPage(searchParams: SearchParams): Promise<number> {
  const { page } = await searchParams;
  return typeof page === "string" && /^[1-9]\d{0,4}$/.test(page)
    ? Number(page)
    : 1;
}

export const pagePath = (path: string, page: number) =>
  page === 1 ? path : `${path}?page=${page}`;
