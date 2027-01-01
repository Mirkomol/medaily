export type SaveStatus =
  | "new"
  | "saved"
  | "pending"
  | "saving"
  | "offline"
  | "signedOut"
  | "conflict"
  | "invalid";

type SaveResult = { ok: true; version: number } | { ok: false; error: string };

type Options<Value> = {
  version: number;
  save: (value: Value, version: number) => Promise<SaveResult>;
  onStatus: (status: SaveStatus) => void;
  delay?: number;
  retryDelay?: number;
};

/**
 * Yozish töxtagach saqlaydi. Sörovlar ketma-ket ketadi: eski matn yangisidan
 * keyin yetib borib, uning ustidan yozilmaydi.
 */
export class Autosaver<Value> {
  #options: Required<Options<Value>>;
  #version: number;
  #status: SaveStatus;
  /** Yuborilgan, lekin natijasi noma'lum matn. Avval shu qayta yuboriladi. */
  #sent: { value: Value } | null = null;
  #next: { value: Value } | null = null;
  #timer: ReturnType<typeof setTimeout> | undefined;
  #running: Promise<void> | null = null;

  constructor(options: Options<Value>) {
    this.#options = { delay: 800, retryDelay: 5000, ...options };
    this.#version = options.version;
    this.#status = options.version === 0 ? "new" : "saved";
  }

  get version() {
    return this.#version;
  }

  get status() {
    return this.#status;
  }

  get hasUnsaved() {
    return Boolean(this.#sent ?? this.#next);
  }

  change(value: Value) {
    this.#next = { value };
    if (this.#status === "conflict") return;
    if (!this.#running) {
      // Aloqa yöqligi haqidagi xabar har bir harfda öchib-yonmaydi.
      if (!["offline", "signedOut"].includes(this.#status)) {
        this.#setStatus("pending");
      }
      this.#schedule(this.#options.delay);
    }
  }

  /** Kutmasdan saqlaydi. Hammasi saqlangan bölsa, `true`. */
  async flush(): Promise<boolean> {
    clearTimeout(this.#timer);
    if (this.#status !== "conflict" && this.hasUnsaved) {
      this.#running ??= this.#run().finally(() => {
        this.#running = null;
      });
    }
    await this.#running;
    return !this.hasUnsaved && this.#status !== "conflict";
  }

  /** Post öchirilganda yoki sahifa yangilanganda: qolgan matn tashlanadi. */
  stop() {
    clearTimeout(this.#timer);
    this.#sent = null;
    this.#next = null;
  }

  async #run() {
    while (this.hasUnsaved) {
      this.#sent ??= this.#next;
      if (this.#sent === this.#next) this.#next = null;
      const { value } = this.#sent as { value: Value };
      this.#setStatus("saving");

      let result: SaveResult;
      try {
        result = await this.#options.save(value, this.#version);
      } catch {
        this.#setStatus("offline");
        this.#schedule(this.#options.retryDelay);
        return;
      }

      if (result.ok) {
        this.#sent = null;
        this.#version = result.version;
        continue;
      }
      // Server rad etgan matn bazaga tushmagan: yangirog'i bölsa, usha ketadi.
      this.#next ??= this.#sent;
      this.#sent = null;
      if (result.error === "signedOut") {
        this.#setStatus("signedOut");
        this.#schedule(this.#options.retryDelay);
      } else {
        this.#setStatus(result.error === "invalid" ? "invalid" : "conflict");
      }
      return;
    }
    this.#setStatus("saved");
  }

  #schedule(delay: number) {
    clearTimeout(this.#timer);
    this.#timer = setTimeout(() => void this.flush(), delay);
  }

  #setStatus(status: SaveStatus) {
    this.#status = status;
    this.#options.onStatus(status);
  }
}
