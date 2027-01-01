import type { Extensions } from "@tiptap/core";
import { Image } from "@tiptap/extension-image";
import { TableKit } from "@tiptap/extension-table";
import { StarterKit } from "@tiptap/starter-kit";
import { mediaKeyOf } from "@/modules/media/url";
import { isSafeLink } from "./link";

/** Faqat shu saytga yuklangan rasm: begona havola öchib qolishi mumkin. */
const PostImage = Image.extend({
  parseHTML() {
    return [
      {
        tag: "img[src]",
        getAttrs: (element) =>
          mediaKeyOf(element.getAttribute("src")) ? null : false,
      },
    ];
  },
});

/** Muharrir, serverdagi tekshiruv va öquvchi sahifasi uchun umumiy tuzilma. */
export const postExtensions: Extensions = [
  StarterKit.configure({
    heading: { levels: [2, 3] },
    underline: false,
    link: {
      openOnClick: false,
      defaultProtocol: "https",
      isAllowedUri: isSafeLink,
      HTMLAttributes: { rel: "noopener noreferrer", target: null },
    },
  }),
  PostImage,
  TableKit.configure({ table: { resizable: false, renderWrapper: true } }),
];
