import { getSchema, type JSONContent } from "@tiptap/core";
import { Node } from "@tiptap/pm/model";
import { mediaKeyOf } from "@/modules/media/url";
import { postExtensions } from "./extensions";

const schema = getSchema(postExtensions);
const SAFE_LINK = /^(?:https?:\/\/|mailto:|tel:|\/(?!\/)|#)/i;

export const emptyDocument: JSONContent = {
  type: "doc",
  content: [{ type: "paragraph" }],
};

/**
 * Brauzerdan kelgan hujjatni tekshiradi: faqat tanish bloklar, saytning öz
 * rasmlari va xavfsiz havolalar ötadi. Aks holda `null`.
 */
export function parseDocument(value: unknown): JSONContent | null {
  try {
    const doc = Node.fromJSON(schema, value);
    doc.check();
    let safe = doc.type.name === "doc";
    doc.descendants((node) => {
      if (node.type.name === "image" && !mediaKeyOf(node.attrs.src)) {
        safe = false;
      }
      for (const mark of node.marks) {
        if (mark.type.name === "link" && !SAFE_LINK.test(mark.attrs.href)) {
          safe = false;
        }
      }
    });
    return safe ? (doc.toJSON() as JSONContent) : null;
  } catch {
    return null;
  }
}

/** Matn ham, rasm ham bölmasa, post bösh hisoblanadi. */
export function isEmptyDocument(content: JSONContent): boolean {
  if (content.type === "image") return false;
  if (content.type === "text") return !content.text?.trim();
  return (content.content ?? []).every(isEmptyDocument);
}
