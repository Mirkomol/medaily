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

  const parts = new Intl.DateTimeFormat("en-GB", {
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: TIME_ZONE,
  }).formatToParts(date);
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((item) => item.type === type)?.value ?? "";

  const day = `${Number(part("day"))}-${UZBEK_MONTHS[Number(part("month")) - 1]}, ${part("year")}`;
  return time ? `${day}, ${part("hour")}:${part("minute")}` : day;
}
