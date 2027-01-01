// "Cubot" telefon markasi, qolgan "...bot" nomlari dasturlarniki.
const BOT = /(?<!cu)bot|crawl|spider|headless|lighthouse|preview/i;

/** Köp qidiruv dasturlari sahifani brauzerdek ochadi, ular öquvchi emas. */
export const isBot = (userAgent: string) => !userAgent || BOT.test(userAgent);
