import { getLocale, getTranslations } from "next-intl/server";
import { dateOfDay } from "@/shared/day";
import { formatDate } from "@/shared/i18n/format-date";

type Day = { day: number; views: number };

/** Kunlik öqishlar. Aniq sonlar ustunga kelinganda va ostidagi jadvalda. */
export async function DailyChart({ days }: { days: Day[] }) {
  const [locale, t, home] = await Promise.all([
    getLocale(),
    getTranslations("admin.stats"),
    getTranslations("home"),
  ]);
  const max = Math.max(...days.map(({ views }) => views));
  const peak = days.findLastIndex(({ views }) => views === max);
  const name = (day: number) => formatDate(dateOfDay(day), locale);

  /** Chetdagi yozuv sahifadan chiqib ketmasligi uchun. */
  const align = (index: number) => {
    if (index < 6) return "left-0";
    return index >= days.length - 6 ? "right-0" : "left-1/2 -translate-x-1/2";
  };

  return (
    <figure>
      <div
        role="img"
        aria-label={t("chart", { max, date: name(days[peak].day) })}
        className="flex h-48 items-stretch gap-0.5 border-b border-line pt-7"
      >
        {days.map(({ day, views }, index) => (
          <div
            key={day}
            className="group relative flex min-w-0 flex-1 flex-col items-center justify-end"
          >
            {index === peak && max > 0 && (
              <span className="absolute -top-6 text-[14px] leading-6 text-muted group-hover:invisible">
                {views}
              </span>
            )}
            <div
              className={`w-full max-w-6 ${views > 0 ? "min-h-1 rounded-t-[4px] bg-accent group-hover:bg-ink" : "h-0.5 bg-tick"}`}
              style={
                views > 0 ? { height: `${(views / max) * 100}%` } : undefined
              }
            />
            <span
              className={`pointer-events-none absolute -top-7 z-10 hidden rounded-[4px] bg-ink px-2 text-[14px] leading-7 whitespace-nowrap text-paper group-hover:block ${align(index)}`}
            >
              {name(day)}: {views}
            </span>
          </div>
        ))}
      </div>
      <figcaption className="mt-2 flex justify-between text-[14px] text-muted">
        <span>{name(days[0].day)}</span>
        <span>{home("today")}</span>
      </figcaption>
      <details className="mt-4">
        <summary className="w-fit cursor-pointer py-2.5 text-[15px] text-muted hover:text-ink">
          {t("byDay")}
        </summary>
        <table className="w-full tabular-nums">
          <thead>
            <tr className="border-b border-line text-left">
              <th className="py-2 font-semibold">{t("day")}</th>
              <th className="py-2 text-right font-semibold">{t("reads")}</th>
            </tr>
          </thead>
          <tbody>
            {days.toReversed().map(({ day, views }) => (
              <tr key={day} className="border-b border-line">
                <td className="py-2">{name(day)}</td>
                <td className="py-2 text-right">{views}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}
