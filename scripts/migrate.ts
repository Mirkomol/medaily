import { rebuildSearchIndex } from "@/modules/posts/repository";
import { readEnv } from "@/shared/config/env";
import { openDatabase } from "@/shared/db/client";
import { runMigrations } from "@/shared/db/migrate";

const { DATABASE_PATH } = readEnv();
const db = openDatabase(DATABASE_PATH);
runMigrations(db);
rebuildSearchIndex(db);
db.$client.close();
console.log(`Baza tayyor: ${DATABASE_PATH}`);
