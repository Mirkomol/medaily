import type { Locale } from "./locales";

const TIME_ZONE = "Asia/Tashkent";

const UZBEK_MONTHS = [
  "yanvar",
  "fevral",
  "mart",
  "aprel",
  "may",
  "iyun",
  "iyul",
  "avgust",
  "sentabr",
  "oktabr",
  "noyabr",
  "dekabr",
];

function partsOf(date: Date) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: TIME_ZONE,
  }).formatToParts(date);
  return (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((item) => item.type === type)?.value ?? "";
}

/**
 * Chrome'da özbekcha oy nomlari yöq ("2026 M12 12" chiqadi), Node'da esa bor.
 * Server va brauzer bir xil yozishi uchun özbekcha sana qölda yig'iladi.
 */
export function formatDate(
  date: Date,
  locale: Locale,
  { time = false } = {},
): string {
  const timeStyle = time ? "short" : undefined;
  if (locale !== "uz") {
    return new Intl.DateTimeFormat(locale, {
      dateStyle: "long",
      timeStyle,
      timeZone: TIME_ZONE,
    }).format(date);
  }

  const part = partsOf(date);
  const day = `${Number(part("day"))}-${UZBEK_MONTHS[Number(part("month")) - 1]}, ${part("year")}`;
  return time ? `${day}, ${part("hour")}:${part("minute")}` : day;
}

/** Alohida turgan oy nomi, bosh harf bilan: "Yanvar". */
export function formatMonth(month: number, locale: Locale): string {
  const name =
    locale === "uz"
      ? UZBEK_MONTHS[month]
      : new Intl.DateTimeFormat(locale, {
          month: "long",
          timeZone: "UTC",
        }).format(Date.UTC(2027, month, 1));
  return name.charAt(0).toUpperCase() + name.slice(1);
}

/** Toshkent vaqti böyicha oyning nechanchi kuni va oyda necha kun borligi. */
export function monthDay(date: Date) {
  const part = partsOf(date);
  return {
    number: Number(part("day")),
    monthLength: new Date(
      Date.UTC(Number(part("year")), Number(part("month")), 0),
    ).getUTCDate(),
  };
}
