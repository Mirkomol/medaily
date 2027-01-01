# medaily

Uch tilli (özbekcha, inglizcha, ruscha) shaxsiy blog. Raspberry Pi 5'da ishlashga möljallangan.

Hozir tayyor: loyiha asosi, baza, tillar va testlar. Keyingi qadamlar [docs/PLAN.md](docs/PLAN.md) faylida.

## Ishga tushirish

Node.js 22.12 yoki yangirog'i kerak.

```bash
npm install
npm run db:migrate
npm run db:seed   # ixtiyoriy: namuna postlar
npm run dev
```

Sayt <http://localhost:3000> manzilida ochiladi. Baza joyini özgartirish uchun `.env.example` faylini `.env` nomi bilan nusxalang.

## Tekshirish

```bash
npm run lint
npm run typecheck
npm test
npm run build && npm run test:e2e   # Google Chrome kerak
```

## Texnologiyalar

Next.js 16, React 19, TypeScript, Tailwind CSS 4, SQLite + Drizzle ORM, next-intl, Vitest, Playwright, Biome.

## Litsenziya

[MIT](LICENSE)
