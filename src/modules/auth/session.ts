import "server-only";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getLocale } from "next-intl/server";
import { cache } from "react";
import { getAuth } from "./auth";

export const getAdmin = cache(async () => {
  const requestHeaders = await headers();
  const session = await getAuth().api.getSession({ headers: requestHeaders });
  return session?.user ?? null;
});

/** Admin sahifalari uchun. Action va route handler `getAdmin`ni ishlatadi. */
export async function requireAdmin() {
  const admin = await getAdmin();
  if (!admin) redirect(`/${await getLocale()}/admin/login`);
  return admin;
}
