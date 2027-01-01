"use client";

import { type ReactNode, type SyntheticEvent, useState } from "react";
import { ACTIVITY_DAYS, type Activity } from "./activity";

/** Telefonda shu kundan keyingi oy nomi "Bugun" yozuviga tegib ketadi. */
const LAST_PHONE_LABEL = ACTIVITY_DAYS - 36;

const dayOf = (event: SyntheticEvent) => {
  const post =
    event.target instanceof Element && event.target.closest("[data-day]");
  return post ? Number(post.getAttribute("data-day")) : null;
};

/**
 * Sönggi 90 kun: post chiqqan kunlar balandroq. Röyxatdagi post ustiga
 * kelinsa, uning kuni kötariladi.
 */
export function ActivityStrip({
  activity,
  label,
  today,
  children,
}: {
  activity: Activity;
  label: string;
  today: string;
  children: ReactNode;
}) {
  const [active, setActive] = useState<number | null>(null);

  const height = (day: number) => {
    if (day === active) return "h-12";
    return activity.days.includes(day) ? "h-8" : "h-2.5";
  };

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: faqat bezak, amal bajarmaydi
    <div
      onPointerOver={(event) => setActive(dayOf(event))}
      onPointerLeave={() => setActive(null)}
      onFocus={(event) => setActive(dayOf(event))}
      onBlur={() => setActive(null)}
    >
      <div
        role="img"
        aria-label={label}
        className="mb-10 text-[14px] text-muted"
      >
        <div className="flex h-12 items-end gap-0.5">
          {Array.from({ length: ACTIVITY_DAYS }, (_, day) => (
            <span
              // biome-ignore lint/suspicious/noArrayIndexKey: kunlar soni va tartibi özgarmaydi
              key={day}
              className={`min-w-0 flex-1 transition-[height] duration-200 motion-reduce:transition-none ${height(day)} ${activity.days.includes(day) ? "bg-accent" : "bg-tick"}`}
            />
          ))}
        </div>
        <div className="relative mt-2 h-5">
          {activity.months.map(({ day, name }) => (
            <span
              key={day}
              className={`absolute ${day >= LAST_PHONE_LABEL ? "max-[560px]:hidden" : ""}`}
              style={{ left: `${(day / ACTIVITY_DAYS) * 100}%` }}
            >
              {name}
            </span>
          ))}
          <span className="absolute right-0">{today}</span>
        </div>
      </div>
      {children}
    </div>
  );
}
