import { z } from "zod";

const schema = z.object({
  DATABASE_PATH: z.string().min(1).default("./data/medaily.db"),
});

export type Env = z.infer<typeof schema>;

export function readEnv(source: NodeJS.ProcessEnv = process.env): Env {
  return schema.parse(source);
}
