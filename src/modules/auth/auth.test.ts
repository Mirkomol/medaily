import { beforeEach, describe, expect, it } from "vitest";
import { type Database, openDatabase } from "@/shared/db/client";
import { runMigrations } from "@/shared/db/migrate";
import { setAdminAccount } from "./admin-account";
import { createAuth } from "./auth";
import { session, user } from "./schema";

const env = {
  SITE_URL: "http://localhost:3000",
  AUTH_SECRET: "faqat-test-uchun-maxfiy-kalit-0123456789",
};
const email = "admin@example.com";
const password = "test-parol-12345";

let db: Database;

const call = (path: string, body: object) =>
  createAuth(db, env).handler(
    new Request(`${env.SITE_URL}/api/auth${path}`, {
      method: "POST",
      headers: { "content-type": "application/json", origin: env.SITE_URL },
      body: JSON.stringify(body),
    }),
  );

beforeEach(async () => {
  db = openDatabase(":memory:");
  runMigrations(db);
  await setAdminAccount(db, { email, password, env });
});

describe("kirish", () => {
  it("tög'ri parol sessiya ochadi, notög'risi ochmaydi", async () => {
    const wrong = await call("/sign-in/email", { email, password: "xato" });
    expect(wrong.status).toBe(401);
    expect(wrong.headers.get("set-cookie")).toBeNull();

    const right = await call("/sign-in/email", { email, password });
    expect(right.status).toBe(200);
    expect(right.headers.get("set-cookie")).toMatch(/HttpOnly/i);
  });

  it("begona odam röyxatdan öta olmaydi", async () => {
    const response = await call("/sign-up/email", {
      email: "begona@example.com",
      password,
      name: "Begona",
    });
    expect(response.ok).toBe(false);
    expect(await db.$count(user)).toBe(1);
  });

  it("parolni ketma-ket taxmin qilishni tösadi", async () => {
    const statuses: number[] = [];
    for (let i = 0; i < 6; i++) {
      const response = await call("/sign-in/email", {
        email,
        password: `taxmin-${i}`,
      });
      statuses.push(response.status);
    }
    expect(statuses).toEqual([401, 401, 401, 401, 401, 429]);
  });
});

describe("setAdminAccount", () => {
  it("qayta ishga tushirilsa, parolni almashtiradi va sessiyalarni yopadi", async () => {
    await call("/sign-in/email", { email, password });
    expect(await db.$count(session)).toBe(1);

    const result = await setAdminAccount(db, {
      email,
      password: "yangi-parol-12345",
      env,
    });

    expect(result).toBe("updated");
    expect(await db.$count(user)).toBe(1);
    expect(await db.$count(session)).toBe(0);
    expect((await call("/sign-in/email", { email, password })).status).toBe(
      401,
    );
  });

  it("qisqa parolni qabul qilmaydi", async () => {
    await expect(
      setAdminAccount(db, { email, password: "qisqa", env }),
    ).rejects.toThrow(/kamida 12/);
  });
});
