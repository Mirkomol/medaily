import { drizzleAdapter } from "@better-auth/drizzle-adapter";
import { passkey } from "@better-auth/passkey";
import { betterAuth } from "better-auth";
import { readAuthEnv } from "@/shared/config/env";
import { type Database, getDatabase } from "@/shared/db/client";
import * as schema from "./schema";

const DAY = 60 * 60 * 24;

export const MIN_PASSWORD_LENGTH = 12;

export function createAuth(
  db: Database,
  { SITE_URL, AUTH_SECRET }: ReturnType<typeof readAuthEnv>,
) {
  return betterAuth({
    appName: "medaily",
    baseURL: SITE_URL,
    secret: AUTH_SECRET,
    database: drizzleAdapter(db, { provider: "sqlite", schema }),
    emailAndPassword: {
      enabled: true,
      // Hisob faqat `npm run admin:setup` orqali yaratiladi. Shuning uchun
      // kirgan har qanday foydalanuvchi admin hisoblanadi.
      disableSignUp: true,
      minPasswordLength: MIN_PASSWORD_LENGTH,
    },
    session: { expiresIn: 30 * DAY, updateAge: DAY },
    plugins: [passkey({ rpID: new URL(SITE_URL).hostname, rpName: "medaily" })],
    rateLimit: {
      enabled: true,
      storage: "database",
      customRules: { "/sign-in/email": { window: 60, max: 5 } },
    },
    advanced: {
      // Cloudflare öquvchining haqiqiy IP manzilini shu sarlavhada yuboradi.
      ipAddress: { ipAddressHeaders: ["cf-connecting-ip"] },
    },
    telemetry: { enabled: false },
  });
}

type Auth = ReturnType<typeof createAuth>;

const store = globalThis as typeof globalThis & { medailyAuth?: Auth };

export function getAuth(): Auth {
  store.medailyAuth ??= createAuth(getDatabase(), readAuthEnv());
  return store.medailyAuth;
}
