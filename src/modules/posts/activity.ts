import { formatMonth } from "@/shared/i18n/format-date";
import type { Locale } from "@/shared/i18n/locales";

export const ACTIVITY_DAYS = 90;
/** Yonma-yon ikki yozuv telefonda ustma-ust tushmasligi uchun oraliq. */
const LABEL_GAP = 18;

const DAY = 24 * 60 * 60 * 1000;
/** Toshkent vaqti: UTC+5, yozgi vaqt yöq. */
const OFFSET = 5 * 60 * 60 * 1000;

const dayNumber = (date: Date) => Math.floor((date.getTime() + OFFSET) / DAY);

export type Activity = {
  /** Post chiqqan kunlar: 0 eng eski kun, oxirgisi bugun. */
  days: number[];
  months: { day: number; name: string }[];
};

/** Sana chiziqning qaysi kuniga tushadi; undan tashqarida bölsa, `null`. */
export function activityDay(date: Date, now: Date): number | null {
  const day = dayNumber(date) - dayNumber(now) + ACTIVITY_DAYS - 1;
  return day >= 0 && day < ACTIVITY_DAYS ? day : null;
}

export function buildActivity(
  dates: Date[],
  now: Date,
  locale: Locale,
): Activity {
  const days = new Set(dates.flatMap((date) => activityDay(date, now) ?? []));

  const first = dayNumber(now) - ACTIVITY_DAYS + 1;
  const months: Activity["months"] = [];
  for (let day = 0; day < ACTIVITY_DAYS - LABEL_GAP; day++) {
    const date = new Date((first + day) * DAY);
    if (day > 0 && date.getUTCDate() !== 1) continue;
    const previous = months.at(-1);
    // Oyning sönggi kunlaridan boshlansa, keyingi oy nomi muhimroq.
    if (previous && day - previous.day < LABEL_GAP) months.pop();
    months.push({ day, name: formatMonth(date.getUTCMonth(), locale) });
  }
  return { days: [...days].sort((a, b) => a - b), months };
}
