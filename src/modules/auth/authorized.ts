import "server-only";
import type { z } from "zod";
import { getAdmin } from "./session";

export type Failure = { ok: false; error: "signedOut" | "invalid" };

/**
 * Action ochiq HTTP manzil kabi chaqirilishi mumkin: admin action'lari
 * ruxsatni va kelgan ma'lumotni shu orqali tekshiradi.
 */
export async function authorized<Input, Result>(
  schema: z.ZodType<Input>,
  input: unknown,
  run: (input: Input) => Result,
): Promise<Result | Failure> {
  if (!(await getAdmin())) return { ok: false, error: "signedOut" };
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "invalid" };
  return run(parsed.data);
}
