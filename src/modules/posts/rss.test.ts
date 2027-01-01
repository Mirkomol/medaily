import { expect, it } from "vitest";
import { buildRss } from "./rss";

it("maxsus belgilar lentani buzmaydi", () => {
  const xml = buildRss({
    language: "uz",
    description: "Blog",
    url: "https://example.com/uz",
    feedUrl: "https://example.com/uz/rss.xml",
    posts: [
      {
        translationId: 1,
        id: 7,
        slug: "a",
        title: "a < b & \u0001 </title>",
        excerpt: "",
        publishedAt: new Date("2027-01-01T00:00:00Z"),
        minutes: 1,
        coverKey: null,
        tag: null,
        url: "https://example.com/uz/posts/a",
      },
    ],
  });
  expect(xml).toContain("<title>a &lt; b &amp;  &lt;/title&gt;</title>");
  expect(xml).toContain("<pubDate>Fri, 01 Jan 2027 00:00:00 GMT</pubDate>");
  expect(xml).toContain('<guid isPermaLink="false">medaily:uz:7</guid>');
});
