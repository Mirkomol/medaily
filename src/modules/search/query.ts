export const MAX_QUERY_LENGTH = 100;

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

/** `?q=...`, ortiqcha joylarsiz. Bölmasa, bösh matn. */
export async function readQuery(searchParams: SearchParams): Promise<string> {
  const { q } = await searchParams;
  return typeof q === "string" ? q.trim().slice(0, MAX_QUERY_LENGTH) : "";
}
