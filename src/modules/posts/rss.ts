import type { PostSummary } from "./published-repository";

const ENTITIES: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&apos;",
};

const escapeXml = (text: string) =>
  text
    // XML 1.0 bu belgilarni umuman qabul qilmaydi, bittasi butun lentani buzadi.
    // biome-ignore lint/suspicious/noControlCharactersInRegex: aynan shu belgilar olib tashlanadi
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, "")
    .replace(/[&<>"']/g, (character) => ENTITIES[character]);

const element = (name: string, text: string) =>
  `<${name}>${escapeXml(text)}</${name}>`;

type Feed = {
  language: string;
  description: string;
  /** Saytning shu tildagi bosh sahifasi va lentaning özi. */
  url: string;
  feedUrl: string;
  posts: (PostSummary & { url: string })[];
};

export function buildRss(feed: Feed): string {
  const items = feed.posts.map((post) =>
    [
      "<item>",
      element("title", post.title),
      element("link", post.url),
      // Havola özgarsa ham raqam qoladi: öquvchida post ikki marta chiqmaydi.
      `<guid isPermaLink="false">medaily:${feed.language}:${post.id}</guid>`,
      element("pubDate", post.publishedAt.toUTCString()),
      element("description", post.excerpt),
      post.tag ? element("category", post.tag.name) : "",
      "</item>",
    ].join(""),
  );

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel>',
    element("title", "medaily"),
    element("link", feed.url),
    element("description", feed.description),
    element("language", feed.language),
    `<atom:link href="${escapeXml(feed.feedUrl)}" rel="self" type="application/rss+xml"/>`,
    ...items,
    "</channel></rss>",
  ].join("\n");
}
