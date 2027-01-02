# medaily

Uch tilli (özbekcha, inglizcha, ruscha) shaxsiy blog. Raspberry Pi 5'da ishlashga möljallangan.

Hozir tayyor: ochiq sayt (bosh sahifa, post, mavzular, qidiruv, izohlar, RSS, sitemap, ulashish rasmi) va boshqaruv paneli (kirish, vizual muharrir, avtosaqlash, rasm yuklash, nashr qilish, izohlarni tasdiqlash, cookie'siz statistika). Docker bilan serverga örnatiladi. Zaxira hali yöq. Keyingi qadamlar [docs/PLAN.md](docs/PLAN.md) faylida.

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

## Serverga örnatish

Docker va Docker Compose kerak. Maxfiy kalit bilan `.env` fayli bir marta yaratiladi, `SITE_URL` örniga saytning öz manzili yoziladi:

```bash
git clone https://github.com/Mirkomol/medaily.git && cd medaily
(umask 077 && printf 'SITE_URL=https://blog.example.com\nAUTH_SECRET=%s\n' "$(openssl rand -base64 32)" > .env)
docker compose up -d --build --wait
docker compose exec app node scripts/admin-setup.js
```

Sayt serverning özida <http://127.0.0.1:3000> manzilida ochiladi, tashqariga port chiqmaydi. HTTPS manzilni Cloudflare Tunnel yoki Tailscale beradi, masalan faqat öz qurilmalaringiz uchun:

```bash
sudo tailscale serve --bg --https=8443 http://127.0.0.1:3000
```

### Domen

Domen Cloudflare hisobida bölishi kerak. `cloudflared` örnatilgan serverda:

```bash
cloudflared tunnel login
cloudflared tunnel create medaily
cloudflared tunnel route dns medaily blog.example.com
cloudflared tunnel route dns medaily www.blog.example.com
printf 'COMPOSE_PROFILES=tunnel\nTUNNEL_TOKEN=%s\n' "$(cloudflared tunnel token medaily)" >> .env
```

`.env` dagi `SITE_URL` ga ham shu domen yoziladi, keyin `docker compose up -d --wait`. Passkey manzilga bog'liq, uni yangi manzilda qayta qöshing. Cloudflare panelida "Always Use HTTPS" yoqiladi, "Rocket Loader" esa öchiq turadi: u sahifa skriptlarini buzadi.

### Yangilash

Baza yangi versiyaga özi moslanadi:

```bash
git pull && docker compose up -d --build --wait
```

Postlar va rasmlar `medaily_data` nomli Docker volume ichida turadi. `docker compose down -v` ularni butunlay öchiradi, uni ishlatmang.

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
