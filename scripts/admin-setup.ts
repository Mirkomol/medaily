/** Admin hisobini yaratadi yoki parolini almashtiradi: `npm run admin:setup`. */
import { randomBytes } from "node:crypto";
import { appendFileSync } from "node:fs";
import { createInterface } from "node:readline/promises";
import { Writable } from "node:stream";
import { setAdminAccount } from "@/modules/auth/admin-account";
import { readAuthEnv, readEnv } from "@/shared/config/env";
import { openDatabase } from "@/shared/db/client";
import { runMigrations } from "@/shared/db/migrate";

if (!process.stdin.isTTY) {
  console.error("Bu buyruqni terminalda özingiz ishga tushiring.");
  process.exit(1);
}

let hidden = false;
const output = new Writable({
  write(chunk, _encoding, done) {
    if (!hidden) process.stdout.write(chunk);
    done();
  },
});
const terminal = createInterface({
  input: process.stdin,
  output,
  terminal: true,
});

async function ask(question: string) {
  return (await terminal.question(question)).trim();
}

async function askHidden(question: string) {
  process.stdout.write(question);
  hidden = true;
  const answer = await terminal.question("");
  hidden = false;
  process.stdout.write("\n");
  return answer;
}

try {
  const email = await ask("Email (kirish uchun): ");
  if (!/^\S+@\S+\.\S+$/.test(email)) throw new Error("Email notög'ri.");
  const password = await askHidden(
    "Parol (kamida 12 belgi, ekranda körinmaydi): ",
  );
  if (password !== (await askHidden("Parolni takrorlang: "))) {
    throw new Error("Parollar bir xil emas.");
  }

  if (!process.env.AUTH_SECRET) {
    process.env.AUTH_SECRET = randomBytes(32).toString("base64url");
    appendFileSync(".env", `\nAUTH_SECRET=${process.env.AUTH_SECRET}\n`, {
      mode: 0o600,
    });
    console.log("Maxfiy kalit yaratildi va .env fayliga yozildi.");
  }

  const db = openDatabase(readEnv().DATABASE_PATH);
  runMigrations(db);
  const result = await setAdminAccount(db, {
    email,
    password,
    env: readAuthEnv(),
  });
  db.$client.close();
  console.log(
    result === "created"
      ? "Admin hisobi yaratildi. Endi /admin sahifasidan kiring."
      : "Email va parol almashtirildi, barcha qurilmalardan chiqildi.",
  );
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  terminal.close();
}
