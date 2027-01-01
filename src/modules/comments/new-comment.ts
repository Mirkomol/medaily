import { z } from "zod";
import { MAX_NAME_LENGTH, MAX_TEXT_LENGTH } from "./limits";

/** Körinmaydigan boshqaruv belgilari, matn yönalishini ag'daradiganlari ham. */
const HIDDEN = /[\p{Cc}\u200e\u200f\u202a-\u202e\u2066-\u2069]/gu;
const hasLetters = (text: string) => /[\p{L}\p{N}]/u.test(text);

const oneLine = (text: string) =>
  text.replace(/\s/g, " ").replace(HIDDEN, "").replace(/ +/g, " ").trim();

const paragraphs = (text: string) =>
  text
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map((line) => line.replace(/\t/g, " ").replace(HIDDEN, "").trimEnd())
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

export const newComment = z.object({
  translationId: z.number().int().positive(),
  name: z
    .string()
    .max(MAX_NAME_LENGTH)
    .transform(oneLine)
    .refine(hasLetters, "Ism bösh"),
  text: z
    .string()
    // Brauzer qator oxirini bitta, server esa ikkita belgi deb sanashi mumkin.
    .transform(paragraphs)
    .refine((text) => text.length <= MAX_TEXT_LENGTH, "Izoh uzun")
    .refine((text) => text.length > 0, "Izoh bösh"),
  /** Odam körmaydigan maydon: uni faqat spam dasturlari töldiradi. */
  website: z.string(),
});
