import { createHash, randomBytes } from "node:crypto";
import { dayNumber } from "@/shared/day";

const MAX_ENTRIES = 100_000;

type Visit = { ip: string; userAgent: string; translationId: number };

/**
 * Bir odam bir postni bir kunda necha marta ochsa ham, bitta öqish sanaladi.
 * Buning uchun faqat xesh, faqat xotirada turadi. Tuzi har kuni yangilanadi:
 * kechagi odamni bugun ham, IP manzilni esa umuman tanib bölmaydi.
 */
export class VisitorLog {
  readonly #limit: number;
  readonly #seen = new Set<string>();
  #day = Number.NaN;
  #salt = "";

  constructor(limit = MAX_ENTRIES) {
    this.#limit = limit;
  }

  /** Shu kundagi birinchi öqish bölsa, `true`. */
  add({ ip, userAgent, translationId }: Visit, now: Date): boolean {
    const day = dayNumber(now);
    if (day !== this.#day) {
      this.#day = day;
      this.#salt = randomBytes(32).toString("hex");
      this.#seen.clear();
    }
    const key = createHash("sha256")
      .update(JSON.stringify([this.#salt, ip, userAgent, translationId]))
      .digest("base64");
    // Joy tugasa, sanash töxtaydi: soxta sörovlar xotirani töldirmaydi.
    if (this.#seen.has(key) || this.#seen.size >= this.#limit) return false;
    this.#seen.add(key);
    return true;
  }
}
