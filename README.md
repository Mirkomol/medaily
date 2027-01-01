# medaily

Uch tilli (özbekcha, inglizcha, ruscha) shaxsiy blog. Raspberry Pi 5'da ishlashga möljallangan.

Hozir tayyor: ochiq sayt (bosh sahifa, post, mavzular, qidiruv, izohlar, RSS, sitemap, ulashish rasmi) va boshqaruv paneli (kirish, vizual muharrir, avtosaqlash, rasm yuklash, nashr qilish, izohlarni tasdiqlash, cookie'siz statistika). Docker va zaxira hali yöq. Keyingi qadamlar [docs/PLAN.md](docs/PLAN.md) faylida.

## Ishga tushirish

Node.js 22.12 yoki yangirog'i kerak.

```bash
npm install
npm run db:migrate
npm run db:seed   # ixtiyoriy: namuna postlar
npm run dev
```

Sayt <http://localhost:3000> manzilida ochiladi. Baza joyini özgartirish uchun `.env.example` faylini `.env` nomi bilan nusxalang.

## Boshqaruv paneli

Admin hisobini yarating. Buyruq email va parol söraydi, maxfiy kalitni `.env` fayliga özi yozadi:

```bash
npm run admin:setup
```

Keyin <http://localhost:3000/admin> sahifasidan kiring. Parol esdan chiqsa, shu buyruqni qayta ishga tushiring. "Xavfsizlik" bölimida passkey qöshib, Touch ID bilan kirish mumkin.

## Tekshirish

```bash
npm run lint
npm run typecheck
npm test
npm run build && npm run test:e2e   # Google Chrome kerak
```

## Texnologiyalar

Next.js 16, React 19, TypeScript, Tailwind CSS 4, SQLite + Drizzle ORM, next-intl, Tiptap, Better Auth, sharp, Literata va Onest shriftlari (OFL), Vitest, Playwright, Biome.

## Litsenziya

[MIT](LICENSE)
