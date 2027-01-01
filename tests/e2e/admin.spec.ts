import { expect, type Page, test } from "@playwright/test";
import sharp from "sharp";
import { adminState, testAdmin } from "./admin";

const png = () =>
  sharp({
    create: { width: 1200, height: 600, channels: 3, background: "#1f43b5" },
  })
    .png()
    .toBuffer();

const body = (page: Page) => page.getByRole("textbox", { name: "Post matni" });
const title = (page: Page) =>
  page.getByRole("textbox", { name: "Sarlavha", exact: true });
const slug = (page: Page) =>
  page.getByRole("textbox", { name: "Havola", exact: true });
const status = (page: Page) => page.getByRole("banner").getByRole("status");
const main = (page: Page) => page.getByRole("main");

async function newPost(page: Page, name: string, text: string) {
  await page.goto("/uz/admin");
  await page.getByRole("button", { name: "Yangi post" }).click();
  await title(page).fill(name);
  await title(page).press("Enter");
  await page.keyboard.type(text);
  await expect(status(page)).toHaveText("Saqlandi");
}

async function publish(page: Page, button = "Nashr qilish") {
  await page.getByRole("button", { name: button, exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Yangilash", exact: true }),
  ).toBeDisabled();
}

test.describe("kirmagan odam", () => {
  test("admin sahifalari va rasm yuklash yopiq", async ({ page, request }) => {
    for (const path of [
      "",
      "/comments",
      "/stats",
      "/security",
      "/posts/1",
      "/posts/1/preview/uz",
    ]) {
      await page.goto(`/uz/admin${path}`);
      await expect(page).toHaveURL(/\/uz\/admin\/login$/);
    }
    const upload = await request.post("/api/media", { data: await png() });
    expect(upload.status()).toBe(401);
  });

  test("notög'ri parol kiritmaydi, tög'risi kiritadi, chiqish ishlaydi", async ({
    page,
  }) => {
    await page.goto("/uz/admin/login");
    await page.getByLabel("Email").fill(testAdmin.email);
    await page.getByLabel("Parol").fill("notog'ri-parol");
    await page.getByRole("button", { name: "Kirish", exact: true }).click();
    await expect(page.getByText("Email yoki parol notög'ri.")).toBeVisible();

    await page.getByLabel("Parol").fill(testAdmin.password);
    await page.getByRole("button", { name: "Kirish", exact: true }).click();
    await page.getByRole("button", { name: "Chiqish" }).click();
    await expect(page).toHaveURL(/\/login$/);
    await page.goto("/uz/admin");
    await expect(page).toHaveURL(/\/login$/);
  });
});

test.describe("admin", () => {
  test.use({ storageState: adminState });

  test("yozadi, nashr qiladi, tahrir faqat yangilangach chiqadi", async ({
    page,
  }) => {
    // Server va brauzer bir xil chizmasa, React konsolga xato yozadi.
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await newPost(page, "Birinchi sinov posti", "Salom, dunyo.");
    await page.reload();
    await expect(title(page)).toHaveValue("Birinchi sinov posti");
    await expect(body(page)).toHaveText("Salom, dunyo.");

    await publish(page);
    await expect(slug(page)).toHaveValue("birinchi-sinov-posti");
    await page.reload();
    await expect(
      page.getByText(/Nashr etilgan: \d+-[a-z]+, \d{4}/),
    ).toBeVisible();
    expect(errors).toEqual([]);
    const site = await page.context().newPage();
    await site.goto("/uz");
    await expect(
      site.getByRole("heading", { name: "Birinchi sinov posti" }),
    ).toBeVisible();

    await title(page).fill("Tahrirlangan sinov posti");
    await expect(status(page)).toHaveText("Saqlandi");
    await site.reload();
    await expect(
      site.getByRole("heading", { name: "Birinchi sinov posti" }),
    ).toBeVisible();

    await publish(page, "Yangilash");
    await site.reload();
    await expect(
      site.getByRole("heading", { name: "Tahrirlangan sinov posti" }),
    ).toBeVisible();

    page.on("dialog", (dialog) => dialog.accept());
    await page.getByRole("button", { name: "Saytdan olish" }).click();
    await expect(
      page.getByRole("button", { name: "Nashr qilish" }),
    ).toBeVisible();
    await site.reload();
    await expect(site.getByText("Masofa sensori")).toBeVisible();
    await expect(site.getByText("Tahrirlangan sinov posti")).toHaveCount(0);

    await page.getByRole("button", { name: "Postni öchirish" }).click();
    await expect(page.getByRole("heading", { name: "Postlar" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Masofa" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Tahrirlangan" })).toHaveCount(
      0,
    );
  });

  test("röyxatga chiqib qaytganda oxirgi harflar yöqolmaydi", async ({
    page,
  }) => {
    await newPost(page, "Qaytish sinovi", "Boshi.");
    await page.keyboard.type(" Oxiri.");
    // Avtosaqlashni kutmasdan chiqamiz.
    await page.getByRole("link", { name: "Postlar" }).click();
    await page.getByRole("link", { name: "Qaytish sinovi" }).click();
    await expect(body(page)).toHaveText("Boshi. Oxiri.");

    await body(page).locator("p").last().click();
    await page.keyboard.type(" Yana.");
    await expect(status(page)).toHaveText("Saqlandi");
    await page.reload();
    await expect(body(page)).toHaveText("Boshi. Oxiri. Yana.");
  });

  test("ikki oynadagi tahrir bir-birini öchirmaydi", async ({ page }) => {
    await newPost(page, "Ikki oyna", "Asl matn.");
    const second = await page.context().newPage();
    await second.goto(page.url());
    await title(second).fill("Ikkinchi oynada yozildi");
    await expect(status(second)).toHaveText("Saqlandi");

    await title(page).fill("Eski oynada yozildi");
    await expect(status(page)).toContainText("boshqa oynada");
    await second.reload();
    await expect(title(second)).toHaveValue("Ikkinchi oynada yozildi");
  });

  test("aloqa uzilsa ogohlantiradi, tiklansa özi saqlaydi", async ({
    page,
    context,
  }) => {
    await newPost(page, "Aloqa sinovi", "Bir.");
    await context.setOffline(true);
    await page.keyboard.type(" Ikki.");
    await expect(status(page)).toContainText("Saqlanmadi");
    await context.setOffline(false);
    await expect(status(page)).toHaveText("Saqlandi", { timeout: 15_000 });
    await page.reload();
    await expect(body(page)).toHaveText("Bir. Ikki.");
  });

  test("rasm, kod va jadval qöshadi, körish sahifasida chiqadi", async ({
    page,
  }) => {
    await newPost(page, "Bloklar sinovi", "Matn.");
    await page.keyboard.press("Enter");
    const choosing = page.waitForEvent("filechooser");
    await page.getByRole("button", { name: "Blok qöshish" }).click();
    await main(page).getByRole("button", { name: "Rasm" }).last().click();
    const buffer = await png();
    await (await choosing).setFiles({
      name: "rasm.png",
      mimeType: "image/png",
      buffer,
    });
    const image = body(page).locator("img");
    await expect(image).toHaveAttribute("src", /^\/media\/.+\.webp$/);
    await image.click();
    await page.getByLabel(/Rasm tavsifi/).fill("Köl rang");

    await body(page).locator("p").first().click();
    await page.keyboard.press("Enter");
    await page.getByRole("button", { name: "Blok qöshish" }).click();
    await main(page).getByRole("button", { name: "Jadval" }).click();
    await expect(body(page).locator("table")).toBeVisible();
    await page.getByRole("button", { name: "Ustun qöshish" }).click();
    await expect(body(page).locator("th")).toHaveCount(4);
    await expect(status(page)).toHaveText("Saqlandi");

    await page.getByRole("button", { name: "Körish" }).click();
    await expect(page.getByText("Uni faqat siz körasiz")).toBeVisible();
    const shown = main(page).getByRole("img", { name: "Köl rang" });
    await expect(shown).toBeVisible();
    await expect
      .poll(() => shown.evaluate((img: HTMLImageElement) => img.naturalWidth))
      .toBeGreaterThan(0);
    await expect(main(page).locator("th")).toHaveCount(4);

    // Telefonda keng jadval özi suriladi, sahifa emas.
    await page.setViewportSize({ width: 360, height: 740 });
    const overflow = (element: Element) =>
      element.scrollWidth - element.clientWidth;
    const wrapper = main(page).locator(".tableWrapper");
    expect(await wrapper.evaluate(overflow)).toBeGreaterThan(0);
    expect(await page.locator("html").evaluate(overflow)).toBe(0);
  });

  test("qöyilgan rasm yuklanadi, notanish havola saqlashni töxtatmaydi", async ({
    page,
  }) => {
    await newPost(page, "Qöyish sinovi", "Matn.");
    const paste = (html: string, text: string | null, image?: string) =>
      body(page).evaluate(
        (element, { html, text, image }) => {
          const data = new DataTransfer();
          data.setData("text/html", html);
          if (text) data.setData("text/plain", text);
          if (image) {
            const bytes = Uint8Array.from(atob(image), (c) => c.charCodeAt(0));
            data.items.add(new File([bytes], "a.png", { type: "image/png" }));
          }
          element.dispatchEvent(
            new ClipboardEvent("paste", {
              clipboardData: data,
              bubbles: true,
              cancelable: true,
            }),
          );
        },
        { html, text, image },
      );

    await paste(
      '<p><a href="ftp://a.uz/x">ftp</a> <a href="wiki/a">nisbiy</a> <a href="https://a.uz">oddiy</a></p>',
      "ftp nisbiy oddiy",
    );
    await expect(body(page).getByText("oddiy")).toBeVisible();
    await expect(body(page).locator('a[href^="ftp"]')).toHaveCount(0);
    await expect(status(page)).toHaveText("Saqlandi");

    // Brauzerdagi "Rasmdan nusxa olish": HTML va fayl bor, oddiy matn yöq.
    await paste(
      '<img src="https://example.com/a.png">',
      null,
      (await png()).toString("base64"),
    );
    await expect(body(page).locator('img[src^="/media/"]')).toBeVisible();
    await expect(status(page)).toHaveText("Saqlandi");
  });

  test("tarjima, havola, mavzu, muqova va nashr vaqti", async ({ page }) => {
    await newPost(page, "Sozlamalar sinovi", "Matn.");
    await slug(page).fill("Öz havolam");
    await slug(page).press("Enter");
    await expect(slug(page)).toHaveValue("oz-havolam");
    await page.getByLabel("Mavzu").selectOption("Elektronika");
    await page.getByLabel("Rasm tanlash").setInputFiles({
      name: "muqova.png",
      mimeType: "image/png",
      buffer: await png(),
    });
    await expect(page.getByRole("img", { name: "Muqova rasmi" })).toBeVisible();

    await page.getByLabel("Nashr vaqti").selectOption("Vaqtini tanlash");
    await page.getByRole("button", { name: "Nashr qilish" }).click();
    await expect(page.getByText("Nashr sanasi va vaqtini")).toBeVisible();
    await page.getByLabel("Sana va vaqt").fill("2099-05-01T10:30");
    await publish(page);
    await expect(page.getByText(/Saytda chiqadi: .*2099/)).toBeVisible();

    await page.getByRole("button", { name: "Ruscha, yozilmagan" }).click();
    await page.getByRole("button", { name: "Nusxa olish: Özbekcha" }).click();
    await title(page).fill("Русский заголовок");
    await expect(status(page)).toHaveText("Saqlandi");

    await page.reload();
    await expect(page.getByLabel("Mavzu")).toHaveValue(/\d/);
    await expect(page.getByRole("img", { name: "Muqova rasmi" })).toBeVisible();
    await page.goto("/uz");
    await expect(page.getByText("Masofa sensori")).toBeVisible();
    await expect(page.getByText("Sozlamalar sinovi")).toHaveCount(0);
  });

  test("nashr etilgan post muqovasi bilan saytda ochiladi", async ({
    page,
  }) => {
    await newPost(page, "Muqovali sinov posti", "Qisqa matn.");
    await page.getByLabel("Rasm tanlash").setInputFiles({
      name: "muqova.png",
      mimeType: "image/png",
      buffer: await png(),
    });
    await expect(page.getByRole("img", { name: "Muqova rasmi" })).toBeVisible();
    await publish(page);

    const opened = page.waitForEvent("popup");
    await page.getByRole("link", { name: "Saytda ochish" }).click();
    const site = await opened;
    await expect(site).toHaveURL(/\/uz\/posts\/muqovali-sinov-posti$/);
    await expect(
      site.getByRole("heading", { level: 1, name: "Muqovali sinov posti" }),
    ).toBeVisible();

    await site.goto("/uz");
    const cover = site
      .getByRole("article")
      .filter({ hasText: "Muqovali sinov posti" })
      .locator("img");
    await expect(cover).toHaveJSProperty("naturalWidth", 800);

    // Muqova ulashish rasmining öng chetini töldiradi.
    const share = await page.request.get(
      "/uz/posts/muqovali-sinov-posti/share.png",
    );
    const { data } = await sharp(await share.body())
      .extract({ left: 1100, top: 300, width: 1, height: 1 })
      .raw()
      .toBuffer({ resolveWithObject: true });
    expect(data[2]).toBeGreaterThan(data[0] + 100);
  });

  test("passkey qöshib, parolsiz kiradi", async ({ page }) => {
    const client = await page.context().newCDPSession(page);
    await client.send("WebAuthn.enable");
    await client.send("WebAuthn.addVirtualAuthenticator", {
      options: {
        protocol: "ctap2",
        transport: "internal",
        hasResidentKey: true,
        hasUserVerification: true,
        isUserVerified: true,
        automaticPresenceSimulation: true,
      },
    });
    await page.goto("/uz/admin/security");
    await page.getByRole("button", { name: "Passkey qöshish" }).click();
    await expect(page.getByText("Qöshilgan:")).toBeVisible();

    await page.context().clearCookies();
    await page.goto("/uz/admin/login");
    await page.getByRole("button", { name: "Passkey bilan kirish" }).click();
    await expect(page.getByRole("heading", { name: "Postlar" })).toBeVisible();
  });

  test("telefon kengligida muharrir yonga surilmaydi", async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await newPost(page, "Telefonda yozilgan uzun sarlavha", "Matn.");
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
  });
});

test.describe("JavaScript hali yuklanmagan", () => {
  test.use({ storageState: adminState });

  test("maydon va tugmalar bloklangan turadi", async ({ page }) => {
    await page.route("**/_next/static/**/*.js", (route) => route.abort());
    await page.goto("/uz/admin/posts/1");
    await expect(title(page)).toBeDisabled();
    await page.goto("/uz/admin");
    await expect(page.getByRole("button", { name: "Chiqish" })).toBeDisabled();
  });
});
