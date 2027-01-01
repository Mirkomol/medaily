/** Öquvchi bilan muallif orasidagi yöl: qidiruv, izoh, statistika. */
import { type Browser, expect, type Page, test } from "@playwright/test";
import { adminState } from "./admin";

const SENSOR = "/uz/posts/masofa-sensori-sovuqda-nega-adashadi";
const SQLITE = "/uz/posts/sqlite-yetadi";

const results = (page: Page) =>
  page.getByRole("region", { name: /topildi|topilmadi/ });

async function openAdmin(browser: Browser) {
  const context = await browser.newContext({ storageState: adminState });
  return context.newPage();
}

test("qidiruv o' va ö ni farqlamaydi, yopiq postni körsatmaydi", async ({
  page,
}) => {
  await page.goto("/uz");
  await page.getByRole("link", { name: "Qidirish" }).click();
  const field = page.getByRole("searchbox", { name: "Postlar ichidan" });
  await expect(field).toBeFocused();
  await field.fill("sensor o'lchay");
  await field.press("Enter");

  await expect(page).toHaveURL(/\/uz\/search\?q=sensor/);
  await expect(field).toHaveValue("sensor o'lchay");
  await expect(
    results(page).getByRole("heading", { name: "1 ta post topildi" }),
  ).toBeVisible();
  await expect(
    results(page).getByRole("link", { name: /^Masofa sensori/ }),
  ).toBeVisible();

  for (const query of ["kelajakdagi", "qoralama", '"*']) {
    await field.fill(query);
    await page.getByRole("button", { name: "Qidirish" }).click();
    await expect(page.getByText("Hech narsa topilmadi")).toBeVisible();
    await expect(field).toHaveValue(query);
  }
});

test("qidiruv JavaScript'siz ham ishlaydi", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto("/ru/search");
  await page.getByRole("searchbox").fill("датчик");
  await page.getByRole("button", { name: "Найти" }).click();
  await expect(page.getByText("Найдена 1 запись")).toBeVisible();
  await context.close();
});

test("izoh faqat tasdiqlangach chiqadi, keyin öchiriladi", async ({
  page,
  browser,
}) => {
  const text = "Namlik ham ta'sir qiladimi?\n<b>Rahmat</b>";
  await page.goto(SENSOR);
  await page.getByLabel("Ismingiz").fill("Sinov öquvchi");
  await page.getByLabel("Fikringiz").fill(text);
  await page.getByRole("button", { name: "Izoh yuborish" }).click();
  await expect(page.getByRole("status")).toContainText("Izoh yuborildi");
  await expect(page.getByRole("status")).toBeFocused();

  // Boshqa sahifadan qaytilganda xabar fokusni yana olib qöymaydi.
  await page.getByRole("link", { name: "medaily" }).first().click();
  await expect(page).toHaveURL(/\/uz$/);
  await page.goBack();
  await expect(page.getByRole("status")).toBeVisible();
  await expect(page.getByRole("status")).not.toBeFocused();

  const comment = page.getByRole("listitem").filter({ hasText: "Rahmat" });
  await page.reload();
  await expect(page.getByLabel("Ismingiz")).toBeVisible();
  await expect(comment).toHaveCount(0);

  const admin = await openAdmin(browser);
  admin.on("dialog", (dialog) => dialog.accept());
  await admin.goto("/uz/admin");
  await admin.getByRole("link", { name: /^Izohlar \(\d+\)$/ }).click();
  const pending = admin.getByRole("region", { name: "Tasdiq kutmoqda" });
  const approved = admin.getByRole("region", { name: "Saytda körinadi" });
  const item = (region: typeof pending) =>
    region.getByRole("article").filter({ hasText: "Sinov öquvchi" });
  await item(pending).getByRole("button", { name: "Tasdiqlash" }).click();
  await expect(item(approved)).toBeVisible();
  await expect(item(pending)).toHaveCount(0);

  await page.reload();
  await expect(comment).toBeVisible();
  // Oddiy matn: teglar bajarilmaydi.
  await expect(comment).toContainText("<b>Rahmat</b>");

  await item(approved).getByRole("button", { name: "Öchirish" }).click();
  await expect(item(approved)).toHaveCount(0);
  await page.reload();
  await expect(page.getByLabel("Ismingiz")).toBeVisible();
  await expect(comment).toHaveCount(0);
  await admin.context().close();
});

test("brauzer sendBeacon'ni öchirib qöygan bölsa ham, post ochiladi", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "sendBeacon", { value: undefined });
  });
  const errors: Error[] = [];
  page.on("pageerror", (error) => errors.push(error));
  await page.goto(SENSOR);
  // Forma ishlasa, sahifa skriptlari ham ishga tushgan.
  await page.getByLabel("Ismingiz").fill("Ali");
  await page.getByLabel("Fikringiz").fill("matn");
  await page.route("**/*", (route) => route.abort());
  await page.getByRole("button", { name: "Izoh yuborish" }).click();
  await expect(page.getByText("Izoh yuborilmadi.")).toBeVisible();
  expect(errors).toEqual([]);
});

test("aloqa uzilsa, izoh matni yöqolmaydi", async ({ page, context }) => {
  await page.goto(SENSOR);
  await page.getByLabel("Ismingiz").fill("Ali");
  await page.getByLabel("Fikringiz").fill("Uzun fikr");
  await context.setOffline(true);
  await page.getByRole("button", { name: "Izoh yuborish" }).click();
  await expect(page.getByText("Izoh yuborilmadi.")).toBeVisible();
  await expect(page.getByLabel("Fikringiz")).toHaveValue("Uzun fikr");
});

test("köp izoh ham, spam ham navbatga tushmaydi", async ({ browser }) => {
  const reader = await browser.newContext({
    extraHTTPHeaders: { "cf-connecting-ip": "203.0.113.7" },
  });
  const page = await reader.newPage();
  const send = async (text: string, trap = "") => {
    await page.goto(SQLITE);
    await page.getByLabel("Ismingiz").fill("Spamchi");
    await page.getByLabel("Fikringiz").fill(text);
    await page
      .locator("input[name=website]")
      .evaluate((input: HTMLInputElement, value) => {
        input.value = value;
      }, trap);
    await page.getByRole("button", { name: "Izoh yuborish" }).click();
  };
  await send("tuzoqqa tushgan", "https://example.com");
  await expect(page.getByRole("status")).toBeVisible();
  for (let n = 1; n <= 5; n++) {
    await send(`izoh ${n}`);
    await expect(page.getByRole("status")).toBeVisible();
  }
  await send("izoh 6");
  await expect(page.getByText("Hozir izohlar juda köp.")).toBeVisible();
  await reader.close();

  const admin = await openAdmin(browser);
  await admin.goto("/uz/admin/comments");
  const spam = admin.getByRole("article").filter({ hasText: "Spamchi" });
  await expect(spam).toHaveCount(5);
  await expect(spam.filter({ hasText: "tuzoqqa" })).toHaveCount(0);
  await admin.context().close();
});

test("bir odamning takror öqishi bitta, muallifniki esa sanalmaydi", async ({
  browser,
  request,
}) => {
  const userAgent = "Mozilla/5.0 (Macintosh) Chrome/149.0 Safari/537.36";
  const open = async (page: Page) => {
    const sent = page.waitForResponse(/\/api\/views\/\d+$/);
    await page.goto(SQLITE);
    const response = await sent;
    expect(response.status()).toBe(204);
    return response.url();
  };
  const admin = await (
    await browser.newContext({ storageState: adminState, userAgent })
  ).newPage();
  const row = admin.getByRole("row").filter({ hasText: "SQLite" });

  const url = await open(admin);
  const reader = await browser.newContext({ userAgent });
  const page = await reader.newPage();
  await open(page);
  await open(page);
  expect(await reader.cookies()).toEqual([]);
  // Boshqa saytdan yoki dasturdan kelgan sörov ham sanalmaydi.
  await request.post(url, { headers: { "user-agent": userAgent } });

  await admin.goto("/uz/admin/stats");
  await expect(row.getByRole("cell").nth(1)).toHaveText("1");
  await expect(row.getByRole("cell").nth(2)).toHaveText("1");
  await expect(
    admin.getByRole("heading", { name: "Oxirgi 30 kunda 1 marta öqilgan" }),
  ).toBeVisible();
  await reader.close();
  await admin.context().close();
});
