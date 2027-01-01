/** Faqat ishlab chiqish va e2e testlar uchun namuna postlar. */
import { emptyDocument } from "@/modules/posts/content/document";
import {
  createPost,
  type Draft,
  publish,
  saveDraft,
} from "@/modules/posts/repository";
import { posts } from "@/modules/posts/schema";
import { readEnv } from "@/shared/config/env";
import { openDatabase } from "@/shared/db/client";
import type { Locale } from "@/shared/i18n/locales";

const paragraph = (text: string) => ({
  type: "doc",
  content: [{ type: "paragraph", content: [{ type: "text", text }] }],
});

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
  if (publishedAt) {
    publish(db, key, { version: 1, publishedAt, now: new Date() });
  }
}

if ((await db.$count(posts)) > 0) {
  console.log("Bazada postlar bor, namuna qöshilmadi.");
} else {
  const date = new Date("2026-12-12");
  const sensor = createPost(db);
  add(
    sensor,
    "uz",
    {
      title: "Masofa sensori sovuqda nega adashadi",
      excerpt: "Ultratovush sensori vaqtni ölchaydi, masofani emas.",
      content: paragraph("Havo sovisa, tovush sekinlashadi."),
    },
    date,
  );
  add(
    sensor,
    "ru",
    {
      title: "Почему датчик расстояния ошибается на холоде",
      excerpt: "Ультразвуковой датчик измеряет время, а не расстояние.",
      content: paragraph("Когда воздух остывает, звук замедляется."),
    },
    date,
  );
  add(createPost(db), "uz", {
    title: "Tugallanmagan qoralama",
    content: paragraph("Bu post saytda körinmasligi kerak."),
  });
  console.log("Namuna postlar qöshildi.");
}
db.$client.close();
