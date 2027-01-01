import { beforeEach, describe, expect, it, vi } from "vitest";
import { Autosaver, type SaveStatus } from "./autosaver";

type Reply = { ok: true; version: number } | { ok: false; error: string };

let statuses: SaveStatus[];
let calls: [string, number][];

/** Har bir sörovga navbatdagi javobni beradi; `Error` aloqa uzilishi. */
function createSaver(replies: (Reply | Error)[] = [], version = 1) {
  return new Autosaver<string>({
    version,
    onStatus: (status) => statuses.push(status),
    save: async (value, current) => {
      calls.push([value, current]);
      const reply = replies.shift() ?? { ok: true, version: current + 1 };
      if (reply instanceof Error) throw reply;
      return reply;
    },
  });
}

beforeEach(() => {
  vi.useFakeTimers();
  statuses = [];
  calls = [];
});

describe("Autosaver", () => {
  it("yozish töxtagach bir marta, oxirgi matnni saqlaydi", async () => {
    const saver = createSaver();
    saver.change("a");
    await vi.advanceTimersByTimeAsync(500);
    saver.change("ab");
    await vi.advanceTimersByTimeAsync(500);
    expect(calls).toEqual([]);
    await vi.advanceTimersByTimeAsync(300);
    expect(calls).toEqual([["ab", 1]]);
    expect(statuses.at(-1)).toBe("saved");
    expect(saver.version).toBe(2);
  });

  it("saqlash paytida yozilgan matn keyingi versiya bilan ketadi", async () => {
    let finish = (_: Reply) => {};
    const saver = new Autosaver<string>({
      version: 1,
      onStatus: () => {},
      save: (value, version) => {
        calls.push([value, version]);
        return new Promise((resolve) => {
          finish = resolve;
        });
      },
    });
    saver.change("a");
    const flushed = saver.flush();
    saver.change("ab");
    saver.change("abc");
    finish({ ok: true, version: 2 });
    await vi.advanceTimersByTimeAsync(0);
    finish({ ok: true, version: 3 });
    expect(await flushed).toBe(true);
    expect(calls).toEqual([
      ["a", 1],
      ["abc", 2],
    ]);
  });

  it("aloqa uzilsa, avval natijasi noma'lum matnni qayta yuboradi", async () => {
    const saver = createSaver([new Error("aloqa yöq")]);
    saver.change("a");
    expect(await saver.flush()).toBe(false);
    expect(saver.status).toBe("offline");

    saver.change("ab");
    await vi.advanceTimersByTimeAsync(5000);
    expect(calls).toEqual([
      ["a", 1],
      ["a", 1],
      ["ab", 2],
    ]);
    expect(saver.hasUnsaved).toBe(false);
  });

  it("qaytadan kirilgach özi saqlaydi", async () => {
    const saver = createSaver([{ ok: false, error: "signedOut" }]);
    saver.change("a");
    expect(await saver.flush()).toBe(false);
    expect(saver.status).toBe("signedOut");
    await vi.advanceTimersByTimeAsync(5000);
    expect(saver.status).toBe("saved");
  });

  it("ziddiyatdan keyin boshqa yozmaydi va matnni yöqotmaydi", async () => {
    const saver = createSaver([{ ok: false, error: "conflict" }]);
    saver.change("a");
    expect(await saver.flush()).toBe(false);
    saver.change("ab");
    await vi.advanceTimersByTimeAsync(60_000);
    expect(await saver.flush()).toBe(false);
    expect(calls).toHaveLength(1);
    expect(saver.status).toBe("conflict");
    expect(saver.hasUnsaved).toBe(true);
  });

  it("rad etilgan matn tuzatilsa, yana saqlaydi", async () => {
    const saver = createSaver([{ ok: false, error: "invalid" }]);
    saver.change("a");
    await saver.flush();
    expect(saver.status).toBe("invalid");
    saver.change("b");
    expect(await saver.flush()).toBe(true);
  });
});
