/** Klaviatura va telefonlar tutuq belgisini shularning biri bilan yozadi. */
const APOSTROPHES = /['`´‘’ʹʻʼ′]/g;
const MARKS = /\p{M}/gu;
const SEPARATORS = /[^\p{L}\p{N}]+/u;

const MAX_WORDS = 8;

/**
 * Qidiruv uchun matnni soddalashtiradi: "Yöq", "yo'q" va "yoʻq" bir xil
 * "yoq" böladi, ruscha "ё" esa "е". Baza ham, sörov ham shundan ötadi.
 */
export const foldText = (text: string) =>
  text
    .replace(APOSTROPHES, "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(MARKS, "");

/**
 * Öquvchi yozganidan FTS5 sörovi. Har sözning boshi mos kelsa yetadi:
 * "sensor" yozilsa, "sensorni" ham topiladi. Söz bölmasa, `null`.
 */
export function toMatchQuery(text: string): string | null {
  const words = foldText(text)
    .split(SEPARATORS)
    .filter(Boolean)
    .slice(0, MAX_WORDS);
  if (words.length === 0) return null;
  // Bitta harfning boshi deyarli hamma matnga mos keladi, u aynan izlanadi.
  return words
    .map((word) => (word.length > 1 ? `"${word}"*` : `"${word}"`))
    .join(" ");
}
