/** Faqat ishlab chiqish va e2e testlar uchun namuna postlar. */
import type { JSONContent } from "@tiptap/core";
import { eq } from "drizzle-orm";
import { emptyDocument } from "@/modules/posts/content/document";
import {
  changeSlug,
  createPost,
  type Draft,
  publish,
  saveDraft,
  setTag,
} from "@/modules/posts/repository";
import { posts, tags } from "@/modules/posts/schema";
import { readEnv } from "@/shared/config/env";
import { openDatabase } from "@/shared/db/client";
import type { Locale } from "@/shared/i18n/locales";

const text = (value: string) => ({ type: "text", text: value });
const block = (type: string, ...content: JSONContent[]): JSONContent => ({
  type,
  content,
});
const paragraph = (value: string) => block("paragraph", text(value));
const heading = (value: string): JSONContent => ({
  ...block("heading", text(value)),
  attrs: { level: 2 },
});
const doc = (...content: JSONContent[]) => block("doc", ...content);

const now = new Date();
const daysFromNow = (days: number) =>
  new Date(now.getTime() + days * 24 * 60 * 60 * 1000);

const db = openDatabase(readEnv().DATABASE_PATH);

function add(
  postId: number,
  locale: Locale,
  draft: Partial<Draft>,
  publishedAt?: Date,
) {
  const key = { postId, locale };
  saveDraft(db, key, 0, {
    title: "",
    excerpt: "",
    content: emptyDocument,
    ...draft,
  });
  if (publishedAt) publish(db, key, { version: 1, publishedAt, now });
}

function addTag(postId: number, slug: string) {
  const tag = db.select().from(tags).where(eq(tags.slug, slug)).get();
  setTag(db, postId, tag?.id ?? null);
}

if ((await db.$count(posts)) > 0) {
  console.log("Bazada postlar bor, namuna qöshilmadi.");
} else {
  const sensor = createPost(db);
  add(
    sensor,
    "uz",
    {
      title: "Masofa sensori sovuqda nega adashadi",
      excerpt: "Ultratovush sensori vaqtni ölchaydi, masofani emas.",
      content: doc(
        paragraph(
          "HC-SR04 sensori masofani ölchamaydi. U tovush yuboradi, aks-sado qaytguncha ketgan vaqtni beradi, qolganini biz hisoblaymiz.",
        ),
        paragraph("Havo sovisa, tovush sekinlashadi, kod esa buni bilmaydi."),
        heading("Haroratni hisobga qöshamiz"),
        {
          ...block(
            "codeBlock",
            text(
              "const float TEMP_C = -10;\nfloat tovush = 331.3 + 0.606 * TEMP_C;      // m/s\n\nlong vaqt = pulseIn(ECHO, HIGH);            // mikrosekund",
            ),
          ),
          attrs: { language: "arduino" },
        },
        block(
          "blockquote",
          paragraph("Sensor xato qilmaydi. Biz unga notög'ri savol beramiz."),
        ),
      ),
    },
    daysFromNow(-20),
  );
  add(
    sensor,
    "ru",
    {
      title: "Почему датчик расстояния ошибается на холоде",
      excerpt: "Ультразвуковой датчик измеряет время, а не расстояние.",
      content: doc(paragraph("Когда воздух остывает, звук замедляется.")),
    },
    daysFromNow(-20),
  );
  addTag(sensor, "elektronika");

  const sqlite = createPost(db);
  add(
    sqlite,
    "uz",
    {
      title: "Kichik sayt uchun SQLite nega yetadi",
      content: doc(
        paragraph("Bitta fayl, alohida serversiz baza. Qayerda qulay?"),
      ),
    },
    daysFromNow(-50),
  );
  addTag(sqlite, "dasturlash-va-ai");
  // Eski havola: /uz/posts/kichik-sayt-uchun-sqlite-nega-yetadi
  changeSlug(db, { postId: sqlite, locale: "uz" }, "sqlite-yetadi");

  add(
    createPost(db),
    "uz",
    {
      title: "Kelajakdagi post",
      content: doc(paragraph("Bu post vaqti kelguncha körinmaydi.")),
    },
    daysFromNow(365),
  );
  add(createPost(db), "uz", {
    title: "Tugallanmagan qoralama",
    content: doc(paragraph("Bu post saytda körinmasligi kerak.")),
  });
  console.log("Namuna postlar qöshildi.");
}
db.$client.close();
