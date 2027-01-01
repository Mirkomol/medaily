import { setAdminAccount } from "@/modules/auth/admin-account";
import { readAuthEnv, readEnv } from "@/shared/config/env";
import { openDatabase } from "@/shared/db/client";
import { testAdmin } from "./admin";

const { DATABASE_PATH } = readEnv();
if (!DATABASE_PATH.endsWith("e2e.db")) {
  throw new Error("Test hisobi faqat e2e bazasida yaratiladi.");
}
const db = openDatabase(DATABASE_PATH);
await setAdminAccount(db, { ...testAdmin, env: readAuthEnv() });
db.$client.close();
