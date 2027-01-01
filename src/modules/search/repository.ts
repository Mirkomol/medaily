import { sql } from "drizzle-orm";
import type { Connection } from "@/shared/db/client";
import type { Locale } from "@/shared/i18n/locales";
import { foldText, toMatchQuery } from "./fold";

const MAX_MATCHES = 500;
const TITLE_WEIGHT = 10;

/** `id` postning bitta tildagi nusxasini bildiradi. */
type Entry = { id: number; locale: Locale; title: string; body: string };

export function addToIndex(db: Connection, entry: Entry) {
  removeFromIndex(db, entry.id);
  db.run(sql`
    insert into search_index (rowid, locale, title, body)
    values (${entry.id}, ${entry.locale}, ${foldText(entry.title)}, ${foldText(entry.body)})
  `);
}

export function removeFromIndex(db: Connection, id: number) {
  db.run(sql`delete from search_index where rowid = ${id}`);
}

export function clearIndex(db: Connection) {
  db.run(sql`delete from search_index`);
}

/** Mos kelgan nusxalar, eng mosi birinchi. Sarlavhadagi söz muhimroq. */
export function findMatches(
  db: Connection,
  { locale, query }: { locale: Locale; query: string },
): number[] {
  const match = toMatchQuery(query);
  if (!match) return [];
  return db
    .all<{ id: number }>(sql`
      select rowid as id from search_index
      where search_index match ${match} and locale = ${locale}
      order by bm25(search_index, 0, ${TITLE_WEIGHT}, 1), rowid desc
      limit ${MAX_MATCHES}
    `)
    .map(({ id }) => id);
}
