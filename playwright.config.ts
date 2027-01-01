import { defineConfig } from "@playwright/test";

const port = 3100;
const env = { DATABASE_PATH: "./data/e2e.db", PORT: String(port) };

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL: `http://localhost:${port}`,
    channel: "chrome",
    locale: "uz-UZ",
    trace: "on-first-retry",
  },
  webServer: {
    // Avval `npm run build` ishlatilgan bölishi kerak.
    // Baza har safar noldan yaratiladi, eski ma'lumot natijani buzmaydi.
    command:
      "rm -f data/e2e.db data/e2e.db-shm data/e2e.db-wal && npm run db:migrate && npm run db:seed && npm run start",
    url: `http://localhost:${port}/uz`,
    env,
    reuseExistingServer: false,
  },
});
