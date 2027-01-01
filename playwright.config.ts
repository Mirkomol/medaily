import { defineConfig } from "@playwright/test";

// Port band bölsa: E2E_PORT=3199 npm run test:e2e
const port = Number(process.env.E2E_PORT ?? 3100);
const env = {
  DATABASE_PATH: "./data/e2e.db",
  MEDIA_PATH: "./data/e2e-media",
  SITE_URL: `http://localhost:${port}`,
  AUTH_SECRET: "faqat-e2e-testlar-uchun-maxfiy-emas",
  PORT: String(port),
};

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
  projects: [
    { name: "kirish", testMatch: "login.setup.ts" },
    { name: "sayt", testMatch: "*.spec.ts", dependencies: ["kirish"] },
  ],
  webServer: {
    // Avval `npm run build` ishlatilgan bölishi kerak.
    // Baza har safar noldan yaratiladi, eski ma'lumot natijani buzmaydi.
    command:
      "rm -rf data/e2e.db data/e2e.db-shm data/e2e.db-wal data/e2e-media && npm run db:migrate && npm run db:seed && tsx tests/e2e/setup-admin.ts && npm run start",
    url: `http://localhost:${port}/uz`,
    env,
    reuseExistingServer: false,
  },
});
