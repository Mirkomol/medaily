# medaily

Arxitektura va bosqichlar: `docs/PLAN.md`.

- Oqim: öqish sahifa -> service -> repository -> baza; yozish server action -> repository -> baza. Modul boshqa modulning jadvaliga murojaat qilmaydi.
- `better-sqlite3` sinxron: service'da sörovdan oldin `await io()` chaqiriladi, aks holda natija build paytida sahifaga yozilib qoladi.
- Har bir server action va route handler ruxsatni (`getAdmin`) va kelgan ma'lumotni özi tekshiradi.
- Ochiq sahifaning 404 va 308 statusi `src/proxy.ts` ichida aniqlanadi: sahifadagi `notFound()` 200 qaytaradi.
- Har bir sahifa `instant = false` eksport qiladi: ma'lumot har sörovda öqiladi, aks holda `next dev` ogohlantiradi.
- Ochiq sahifalar `Suspense`siz töliq yuboriladi: aks holda uzun post yashirin kelib, skript bilan ochiladi.
- Sana `formatDate` bilan yoziladi: Chrome özbekcha oy nomlarini bilmaydi.
- Migratsiya `npm run db:migrate` bilan ishga tushiriladi: u jadval qayta yaratilganda bog'langan qatorlarni saqlab qoladi va qidiruv jadvalini qayta tuzadi.
- Qidiruv jadvali `posts/repository.ts` ichida, nashr bilan bitta tranzaksiyada yangilanadi. Baza ham, sörov ham `foldText`dan ötadi.
- Özbekcha matnda `o'` örniga `ö` yoziladi. UI matni faqat `messages/*.json` ichida, uchala tilda.
- Server Docker'da ishlaydi: `scripts/` dagi buyruqlar `npm run build:scripts` bilan bitta faylga yig'iladi, `.dockerignore` esa faqat röyxatdagi fayllarni ötkazadi. Ildizga yig'ish uchun kerakli yangi fayl qöshilsa, u yerga ham yoziladi.
- Sxema özgarsa: `npm run db:generate`, migratsiya fayli ham commit qilinadi.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
