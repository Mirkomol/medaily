const MAX_KEYS = 10_000;

/**
 * Har bir kalitga `window` millisekundda `max` ta amal. Xotirada turadi:
 * server qayta ishga tushsa, hisob noldan boshlanadi, IP manzil esa bazaga
 * yozilmaydi.
 */
export class RateLimiter {
  readonly #max: number;
  readonly #window: number;
  readonly #used = new Map<string, number[]>();

  constructor({ max, window }: { max: number; window: number }) {
    this.#max = max;
    this.#window = window;
  }

  take(key: string, now: Date): boolean {
    const time = now.getTime();
    const since = time - this.#window;
    const recent = (this.#used.get(key) ?? []).filter((at) => at > since);
    if (recent.length >= this.#max) return false;

    if (!this.#used.has(key) && this.#used.size >= MAX_KEYS) {
      for (const [other, times] of this.#used) {
        if (times.every((at) => at <= since)) this.#used.delete(other);
      }
      if (this.#used.size >= MAX_KEYS) return false;
    }
    this.#used.set(key, [...recent, time]);
    return true;
  }
}
