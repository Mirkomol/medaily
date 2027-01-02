/** Docker uchun: buyruqlarni `tsx` va `node_modules`siz ishlaydigan qiladi. */
import { build } from "esbuild";

await build({
  entryPoints: ["scripts/migrate.ts", "scripts/admin-setup.ts"],
  outdir: "dist/scripts",
  bundle: true,
  platform: "node",
  target: "node22",
  format: "esm",
  // Ichida tayyor dastur fayli bor, u bitta faylga yig'ilmaydi.
  external: ["better-sqlite3"],
  // Ayrim paketlar hali `require` ishlatadi.
  banner: {
    js: 'import { createRequire } from "node:module"; const require = createRequire(import.meta.url);',
  },
});
