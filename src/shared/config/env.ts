import { z } from "zod";

/** Saytning tashqi manzili: havolalar, RSS va passkey shu domendan yasaladi. */
const SITE_URL = z.url().default("http://localhost:3000");

const schema = z.object({
  SITE_URL,
  DATABASE_PATH: z.string().min(1).default("./data/medaily.db"),
  MEDIA_PATH: z.string().min(1).default("./data/media"),
});

const authSchema = z.object({
  SITE_URL,
  AUTH_SECRET: z
    .string({
      error: "AUTH_SECRET yöq. `npm run admin:setup` ni ishga tushiring.",
    })
    .min(32),
});

export type Env = z.infer<typeof schema>;

export function readEnv(source: NodeJS.ProcessEnv = process.env): Env {
  return schema.parse(source);
}

/** Alohida öqiladi: migratsiya va build paytida maxfiy kalit kerak emas. */
export function readAuthEnv(source: NodeJS.ProcessEnv = process.env) {
  return authSchema.parse(source);
}
