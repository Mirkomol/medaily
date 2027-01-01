/** Faqat ishlab chiqish va e2e testlar uchun namuna postlar. */
import { posts, postTranslations } from "@/modules/posts/schema";
import { readEnv } from "@/shared/config/env";
import { openDatabase } from "@/shared/db/client";

const paragraph = (text: string) => ({
  type: "doc",
  content: [{ type: "paragraph", content: [{ type: "text", text }] }],
});

const db = openDatabase(readEnv().DATABASE_PATH);

if ((await db.$count(posts)) > 0) {
  console.log("Bazada postlar bor, namuna qöshilmadi.");
} else {
  db.transaction((tx) => {
    const sensor = tx
      .insert(posts)
      .values({ status: "published", publishedAt: new Date("2026-12-12") })
      .returning()
      .get();
    const draft = tx
      .insert(posts)
      .values({ status: "draft" })
      .returning()
      .get();

    tx.insert(postTranslations)
      .values([
        {
          postId: sensor.id,
          locale: "uz",
          slug: "masofa-sensori-sovuqda",
          title: "Masofa sensori sovuqda nega adashadi",
          excerpt: "Ultratovush sensori vaqtni ölchaydi, masofani emas.",
          content: paragraph("Havo sovisa, tovush sekinlashadi."),
        },
        {
          postId: sensor.id,
          locale: "ru",
          slug: "datchik-rasstoyaniya-na-holode",
          title: "Почему датчик расстояния ошибается на холоде",
          excerpt: "Ультразвуковой датчик измеряет время, а не расстояние.",
          content: paragraph("Когда воздух остывает, звук замедляется."),
        },
        {
          postId: draft.id,
          locale: "uz",
          slug: "qoralama",
          title: "Tugallanmagan qoralama",
          content: paragraph("Bu post saytda körinmasligi kerak."),
        },
      ])
      .run();
  });
  console.log("Namuna postlar qöshildi.");
}
db.$client.close();
