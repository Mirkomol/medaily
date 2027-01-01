import type { JSONContent } from "@tiptap/core";

const WORDS_PER_MINUTE = 200;
const SUMMARY_LENGTH = 180;

/** Hujjatdagi oddiy matn. Bloklar orasiga bösh joy qöyiladi. */
export function plainText(node: JSONContent): string {
  if (node.type === "text") return node.text ?? "";
  if (node.type === "hardBreak") return " ";
  const isInline = node.type === "paragraph" || node.type === "heading";
  return (node.content ?? []).map(plainText).join(isInline ? "" : " ");
}

const words = (text: string) => text.split(/\s+/).filter(Boolean);

export const readingMinutes = (content: JSONContent) =>
  Math.max(1, Math.round(words(plainText(content)).length / WORDS_PER_MINUTE));

/** Muallif qisqa matn yozmagan bölsa, postning boshidan olinadi. */
export function summarize(content: JSONContent): string {
  const blocks = content.content ?? [];
  const text = words(
    blocks
      .filter((block) => block.type !== "heading" && block.type !== "codeBlock")
      .map(plainText)
      .join(" "),
  ).join(" ");
  if (text.length <= SUMMARY_LENGTH) return text;
  const cut = text.slice(0, SUMMARY_LENGTH + 1);
  const end = cut.lastIndexOf(" ");
  return `${cut.slice(0, end > 0 ? end : SUMMARY_LENGTH)}…`;
}

const EMOJI =
  /(?![©®™])\p{Extended_Pictographic}|\p{Regional_Indicator}|\p{Emoji_Modifier}|[\u200d\ufe0f\u20e3]/gu;

/** Ulashish rasmi uchun: chizuvchi har emojini tashqi saytdan yuklaydi. */
export const withoutEmoji = (text: string) =>
  words(text.replace(EMOJI, "")).join(" ");
