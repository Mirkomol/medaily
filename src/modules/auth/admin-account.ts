import type { Database } from "@/shared/db/client";
import { createAuth, MIN_PASSWORD_LENGTH } from "./auth";

type Input = {
  email: string;
  password: string;
  env: Parameters<typeof createAuth>[1];
};

/**
 * Yagona admin hisobini yaratadi. Hisob bor bölsa, email va parolini
 * almashtiradi va barcha qurilmalardan chiqaradi.
 */
export async function setAdminAccount(
  db: Database,
  { email, password, env }: Input,
): Promise<"created" | "updated"> {
  if (password.length < MIN_PASSWORD_LENGTH) {
    throw new Error(`Parol kamida ${MIN_PASSWORD_LENGTH} belgi bölsin.`);
  }

  const { internalAdapter, password: hasher } = await createAuth(db, env)
    .$context;
  const hash = await hasher.hash(password);
  const normalizedEmail = email.trim().toLowerCase();
  const [existing] = await internalAdapter.listUsers(1);

  if (existing) {
    await internalAdapter.updateUser(existing.id, { email: normalizedEmail });
    await internalAdapter.updatePassword(existing.id, hash);
    await internalAdapter.deleteUserSessions(existing.id);
    return "updated";
  }

  const user = await internalAdapter.createUser(
    { email: normalizedEmail, name: "Admin", emailVerified: true },
    { method: "admin" },
  );
  await internalAdapter.linkAccount({
    userId: user.id,
    accountId: user.id,
    providerId: "credential",
    password: hash,
  });
  return "created";
}
