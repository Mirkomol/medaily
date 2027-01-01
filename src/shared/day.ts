const DAY = 24 * 60 * 60 * 1000;
/** Toshkent vaqti: UTC+5, yozgi vaqt yöq. */
const OFFSET = 5 * 60 * 60 * 1000;

/** Toshkent vaqti böyicha kunning tartib raqami. */
export const dayNumber = (date: Date) =>
  Math.floor((date.getTime() + OFFSET) / DAY);

/** Kun raqamidan sana: UTC'da ham, Toshkentda ham aynan shu kunga tushadi. */
export const dateOfDay = (day: number) => new Date(day * DAY);
