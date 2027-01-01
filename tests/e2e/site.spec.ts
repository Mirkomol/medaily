import { expect, test } from "@playwright/test";

test("bosh manzil brauzer tiliga yönaltiradi", async ({ page, browser }) => {
  await page.goto("/");
  await expect(page).toHaveURL(/\/uz$/);

  const russian = await browser.newPage({ locale: "ru-RU" });
  await russian.goto("/");
  await expect(russian).toHaveURL(/\/ru$/);
  await russian.close();
});

test("til almashsa, sahifa va postlar shu tilda chiqadi", async ({ page }) => {
  await page.goto("/uz");
  await expect(page.locator("html")).toHaveAttribute("lang", "uz");
  await expect(
    page.getByRole("heading", { name: "Masofa sensori sovuqda nega adashadi" }),
  ).toBeVisible();

  await page.getByRole("link", { name: "Русский" }).click();
  await expect(page).toHaveURL(/\/ru$/);
  await expect(page.locator("html")).toHaveAttribute("lang", "ru");
  await expect(
    page.getByRole("heading", { name: /Почему датчик расстояния/ }),
  ).toBeVisible();
});

test("qoralama saytda körinmaydi", async ({ page }) => {
  await page.goto("/uz");
  await expect(page.getByText("Masofa sensori")).toBeVisible();
  await expect(page.getByText("Tugallanmagan qoralama")).toHaveCount(0);
});

test("post yöq tilda tushunarli xabar chiqadi", async ({ page }) => {
  await page.goto("/en");
  await expect(page.getByText("No posts yet")).toBeVisible();
});

test("tanlangan rang rejimi qayta yuklanganda saqlanadi", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/uz");
  await page.getByRole("button", { name: "Yorug' yoki qorong'i" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");

  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(page.locator("body")).toHaveCSS(
    "background-color",
    "rgb(20, 22, 27)",
  );
});

test("notanish manzil 404 sahifasini körsatadi", async ({ page }) => {
  const response = await page.goto("/uz/bunday/sahifa");
  expect(response?.status()).toBe(404);
  await expect(
    page.getByRole("heading", { name: "Bunday sahifa yöq" }),
  ).toBeVisible();
});

test("tanlangan rang rejimi 404 sahifasida ham saqlanadi", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/uz");
  await page.getByRole("button", { name: "Yorug' yoki qorong'i" }).click();

  await page.goto("/uz/bunday/sahifa");
  await expect(
    page.getByRole("heading", { name: "Bunday sahifa yöq" }),
  ).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
});

test("telefon kengligida sahifa yonga surilmaydi", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto("/uz");
  await expect(page.getByText("Masofa sensori")).toBeVisible();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});
