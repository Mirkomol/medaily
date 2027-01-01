# medaily: arxitektura va reja

Holati: tasdiqlangan (2027-01-01). Tugagan bosqichlar: 1 (maket), 2 (asos), 3 (admin), 4 (ochiq sayt), 5 (qidiruv, izohlar, statistika).

## Intervyuda kelishilgan

| Savol     | Qaror                                                                          |
| --------- | ------------------------------------------------------------------------------ |
| Yozish    | Saytdagi admin panel, vizual muharrir                                          |
| Tillar    | Özbekcha, inglizcha, ruscha; har bir post istalgan tilda, tarjima ixtiyoriy    |
| Hosting   | Raspberry Pi 5, Docker                                                         |
| Domen     | Egasi sotib oladi; Cloudflare Tunnel orqali ulanadi                            |
| Izohlar   | Ism bilan, röyxatdan ötmasdan, admin tasdig'idan keyin chiqadi                 |
| Dizayn    | Medium'ga yaqin: matn birinchi örinda                                          |
| Qöshimcha | Qidiruv, körishlar statistikasi, teglar, qorong'i rejim, öqish vaqti, RSS, SEO |
| Mavzular  | Dasturlash va AI, elektronika, shaxsiy fikrlar, öqish va tillar                |
| Kod       | Yangi ommaviy repo `medaily`                                                   |
| Zaxira    | Har kecha, shifrlangan, alohida yopiq repoga                                   |

## Arxitektura

Bitta ilova, ichida mustaqil modullar (modular monolith). Bitta muallif va bitta
server uchun mikroservislar ortiqcha murakkablik bölar edi.

```text
Öquvchi -> Cloudflare (HTTPS, CDN) -> Tunnel -> Pi 5: Next.js konteyneri
                                                   |- SQLite (postlar, izohlar, statistika)
                                                   |- media papkasi (rasmlar)
                                                   `- tungi zaxira -> yopiq GitHub repo
```

| Qism     | Tanlov                                               | Sabab                                                                                                                                        |
| -------- | ---------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| Ilova    | Next.js 16 (App Router), React 19, TypeScript strict | Sayt va admin bitta kodda; post har sörovda bazadan öqiladi: SQLite tez, rejalashtirilgan post öz vaqtida chiqadi, kesh yangilash kerak emas |
| Baza     | SQLite (WAL) + Drizzle                               | Alohida server kerak emas, Pi uchun yengil, zaxirasi bitta fayl                                                                              |
| Muharrir | Tiptap, JSON saqlanadi                               | Medium'dagidek yozish; öquvchiga muharrir kodi yuborilmaydi                                                                                  |
| Kirish   | Better Auth: passkey + parol                         | Touch ID bilan kirish; ochiq röyxatdan ötish öchiq                                                                                           |
| Qidiruv  | SQLite FTS5                                          | Tashqi xizmatsiz; `ö`, `o'` va `oʻ` bir xil topiladi                                                                                         |
| Tillar   | next-intl, `/uz`, `/en`, `/ru`                       | Alohida URL va `hreflang`                                                                                                                    |
| Rasmlar  | sharp                                                | Qayta kodlash, ölchamlar, EXIF (joylashuv) olib tashlanadi                                                                                   |
| Sifat    | Biome, Vitest, Playwright, GitHub Actions            | Har push'da tekshiruv                                                                                                                        |

### Kod tuzilishi

```text
src/
  app/[locale]/(site)/ ochiq sahifalar
  app/[locale]/admin/  boshqaruv paneli
  modules/             posts, comments, media, search, analytics, auth
    <modul>/           schema, repository, service, actions, ui
  shared/              db, i18n, ui, config
```

Qoida: sahifa -> service -> repository -> baza. Modul boshqa modulning bazasiga
tög'ridan-tög'ri murojaat qilmaydi.

### Asosiy jadvallar

- `posts`: muqova
- `post_translations`: bitta tildagi ishchi nusxa: sarlavha, slug, qisqa matn, JSON matn, nashr sanasi. Har til alohida nashr etiladi; rejalashtirilgan postning sanasi kelajakda
- `post_revisions`: har nashrda yaratiladigan özgarmas nusxa. Öquvchi shuni köradi, tahrir esa qayta nashr etilmaguncha saytga chiqmaydi
- `slug_redirects`: slug özgarsa, eski havola ishlayveradi
- `comments`: postning bitta tildagi nusxasiga yozilgan izoh; `approved_at` bösh bölsa, tasdiq kutyapti
- `daily_views`: har post uchun kunlik öqishlar soni, boshqa hech narsa
- `search_index`: FTS5 jadvali, nashr etilgan nusxalardan tuziladi va istalgan payt qayta tuzilishi mumkin
- `tags`, `post_tags`, `media`, Better Auth jadvallari

## Xavfsizlik va maxfiylik

- Routerda port ochilmaydi; konteyner root bölmagan foydalanuvchi bilan ishlaydi.
- Har bir admin amali serverda ruxsatni qayta tekshiradi.
- Izohlar oddiy matn: HTML yöq. Spamga qarshi: yashirin maydon, bitta manzildan 10 daqiqada 5 ta izoh, tasdiq navbatida köpi bilan 100 ta izoh.
- Statistika cookie'siz. Bir odamning bir kundagi takror öqishi sanalmaydi: buning uchun IP va brauzer nomining xeshi faqat xotirada, köpi bilan bir kun turadi. Öqishlar va izohlar bilan birga IP manzil saqlanmaydi.
- Parollar, tokenlar, baza va postlar ommaviy repoga tushmaydi.

## Zaxira

- Baza nusxasi har kecha olinadi va shifrlanadi; oxirgi 30 kunlik nusxa saqlanadi.
- Rasm bir marta yuklanadi, shuning uchun repo har kuni kattalashmaydi.
- Ochish kaliti Pi'da emas, egasida turadi. Kalit yöqolsa, zaxirani ochib bölmaydi.
- Qayta tiklash amalda sinab köriladi.

## Bosqichlar

Har bosqich alohida branch va PR, code review'dan keyin `main`ga qöshiladi.

1. **Maket**: bosh sahifa, post, muharrir; yorug' va qorong'i, telefon va kompyuter. Tasdiqlanadi.
2. **Asos**: loyiha, baza, tillar, CI, GitHub repo.
3. **Admin**: kirish, muharrir, avtosaqlash, rasm yuklash, nashr qilish.
4. **Ochiq sayt**: bosh sahifa, post, teglar, RSS, sitemap, ulashish rasmi.
5. **Qidiruv, izohlar, statistika.**
6. **Pi**: Docker, zaxira va tiklash sinovi, uy tarmog'ida ishga tushirish.
7. **Domen**: egasi domen olgach, Cloudflare Tunnel.

## Tayyor deb hisoblanadi

- Yozish, nashr, tahrir, izoh va qidiruv Playwright testlaridan ötadi.
- Post sahifasi Lighthouse'da telefon uchun 95+ ball oladi.
- Klaviatura bilan töliq ishlaydi, kontrast WCAG AA darajasida.
- Zaxiradan toza papkaga tiklash muvaffaqiyatli sinalgan.

## Birinchi versiyaga kirmaydi

Email obuna, AI tarjima, köp muallif, tölovli postlar.
