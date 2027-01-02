import { expect, test } from "@playwright/test";
import sharp from "sharp";

const SITE = `http://localhost:${process.env.E2E_PORT ?? 3100}`;
const POST = "/uz/posts/masofa-sensori-sovuqda-nega-adashadi";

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

test("post töliq öqiladi, kod nusxalanadi, tarjimaga ötadi", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));

  await page.goto("/uz");
  await page.getByRole("link", { name: /^Masofa sensori/ }).click();
  await expect(page).toHaveURL(new RegExp(`${POST}$`));
  await expect(
    page.getByRole("heading", { level: 1, name: /^Masofa sensori/ }),
  ).toBeVisible();

  await page.getByRole("button", { name: "Nusxalash" }).click();
  await expect(page.getByRole("button", { name: "Nusxalandi" })).toBeVisible();
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  expect(copied).toMatch(/^const float TEMP_C = -10;\n/);
  expect(copied).not.toContain("Nusxala");

  await page.getByRole("link", { name: "Читать на русском" }).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "ru");
  await expect(
    page.getByRole("heading", { level: 1, name: /^Почему датчик/ }),
  ).toBeVisible();
  expect(errors).toEqual([]);
});

test("mavzu sahifasida faqat shu mavzudagi postlar", async ({ page }) => {
  await page.goto("/uz");
  await page
    .getByRole("navigation", { name: "Mavzular" })
    .getByRole("link", { name: "Elektronika" })
    .click();
  await expect(page).toHaveURL(/\/uz\/tags\/elektronika$/);
  await expect(page.getByRole("link", { name: "Elektronika" })).toHaveAttribute(
    "aria-current",
    "page",
  );
  await expect(
    page.getByRole("heading", { name: /^Masofa sensori/ }),
  ).toBeVisible();
  // Next.js oldingi sahifani yashirin saqlaydi; rol faqat körinadiganini topadi.
  await expect(page.getByRole("heading", { name: /^Kichik sayt/ })).toHaveCount(
    0,
  );
});

test("eski havola yangisiga, ochilmagan post 404'ga boradi", async ({
  request,
}) => {
  const status = async (path: string) =>
    (await request.get(path, { maxRedirects: 0 })).status();

  const moved = await request.get(
    "/uz/posts/kichik-sayt-uchun-sqlite-nega-yetadi?manba=rss",
    { maxRedirects: 0 },
  );
  expect(moved.status()).toBe(308);
  expect(moved.headers().location).toMatch(
    /\/uz\/posts\/sqlite-yetadi\?manba=rss$/,
  );

  for (const path of [
    "/uz/posts/yoq",
    "/uz/posts/%E0%A4%A",
    "/uz/posts/kelajakdagi-post",
    "/uz/posts/kelajakdagi-post/share.png",
    "/ru/posts/sqlite-yetadi",
    "/uz/tags/yoq",
  ]) {
    expect(await status(path), path).toBe(404);
  }
});

test("RSS, sitemap va robots faqat ochiq postlarni beradi", async ({
  request,
  page,
}) => {
  const rss = await request.get("/uz/rss.xml");
  expect(rss.headers()["content-type"]).toContain("application/rss+xml");
  const feed = await rss.text();
  expect(feed).toContain(`<link>${SITE}${POST}</link>`);

  const sitemap = await (await request.get("/sitemap.xml")).text();
  expect(sitemap).toContain(`<loc>${SITE}${POST}</loc>`);
  for (const text of [feed, sitemap]) {
    expect(text).not.toMatch(/kelajakdagi|Kelajakdagi|qoralama/);
  }
  await page.goto("about:blank");
  const broken = await page.evaluate(
    (documents) =>
      documents.filter((text) =>
        new DOMParser()
          .parseFromString(text, "application/xml")
          .querySelector("parsererror"),
      ).length,
    [feed, sitemap],
  );
  expect(broken).toBe(0);

  const robots = await (await request.get("/robots.txt")).text();
  expect(robots).toContain(`Sitemap: ${SITE}/sitemap.xml`);
});

test("havola ulashilganda sarlavha, tarjimalar va rasm topiladi", async ({
  request,
}) => {
  const response = await request.get(POST, {
    headers: { "user-agent": "TelegramBot (like TwitterBot)" },
  });
  const html = await response.text();
  const head = html.slice(0, html.indexOf("</head>"));
  expect(head).toContain(
    '<meta property="og:title" content="Masofa sensori sovuqda nega adashadi"/>',
  );
  expect(head).toContain(`<link rel="canonical" href="${SITE}${POST}"/>`);
  expect(head).toMatch(/hrefLang="ru" href="[^"]+\/ru\/posts\/pochemu/);

  const image = head.match(/property="og:image" content="([^"]+)"/)?.[1];
  for (const url of [image ?? "", "/uz/share.png"]) {
    const file = await request.get(url);
    expect(file.headers()["content-type"]).toBe("image/png");
    expect(await sharp(await file.body()).metadata()).toMatchObject({
      width: 1200,
      height: 630,
    });
  }
});

test("post JavaScript'siz ham öqiladi", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto(POST);
  await expect(
    page.getByText("Havo sovisa, tovush sekinlashadi"),
  ).toBeVisible();
  await context.close();
});

test("himoya sarlavhalari bor", async ({ request }) => {
  const page = await request.get("/uz");
  expect(page.headers()).toMatchObject({
    "x-content-type-options": "nosniff",
    "content-security-policy": expect.stringContaining("frame-ancestors"),
  });
});
