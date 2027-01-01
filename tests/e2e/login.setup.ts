import { expect, test as setup } from "@playwright/test";
import { adminState, testAdmin } from "./admin";

setup("admin kiradi", async ({ page }) => {
  await page.goto("/uz/admin");
  await expect(page).toHaveURL(/\/uz\/admin\/login$/);
  await page.getByLabel("Email").fill(testAdmin.email);
  await page.getByLabel("Parol").fill(testAdmin.password);
  await page.getByRole("button", { name: "Kirish", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Postlar" })).toBeVisible();
  await page.context().storageState({ path: adminState });
});
