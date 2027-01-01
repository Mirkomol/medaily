import { cpSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, it } from "vitest";
import { openDatabase } from "./client";
import { runMigrations } from "./migrate";

/** Faqat birinchi `count` ta migratsiyadan iborat papka. */
function firstMigrations(count: number) {
  const folder = mkdtempSync(join(tmpdir(), "medaily-"));
  cpSync("./drizzle", folder, { recursive: true });
  const path = join(folder, "meta/_journal.json");
  const journal = JSON.parse(readFileSync(path, "utf8"));
  journal.entries = journal.entries.slice(0, count);
  writeFileSync(path, JSON.stringify(journal));
  return folder;
}

it("eski bazadagi postlar yangi sxemaga yöqolmasdan ötadi", () => {
  const db = openDatabase(":memory:");
  runMigrations(db, firstMigrations(1));
  db.$client.exec(`
    insert into posts values (1, 'published', 1000, 1, 2), (2, 'draft', null, 1, 2);
    insert into post_translations values
      (10, 1, 'uz', 'nashr', 'Nashr', 'qisqa', '{"type":"doc"}', 1, 2),
      (11, 2, 'uz', 'qoralama', 'Qoralama', '', '{"type":"doc"}', 1, 2);
  `);

  runMigrations(db);

  const rows = db.$client
    .prepare(
      `select t.id, t.version, t.published_at, r.title, r.content
       from post_translations t
       left join post_revisions r on r.id = t.published_revision_id
       order by t.id`,
    )
    .all();
  expect(rows).toEqual([
    {
      id: 10,
      version: 1,
      published_at: 1000,
      title: "Nashr",
      content: '{"type":"doc"}',
    },
    { id: 11, version: 1, published_at: null, title: null, content: null },
  ]);
  expect(db.$client.pragma("foreign_keys", { simple: true })).toBe(1);
});
