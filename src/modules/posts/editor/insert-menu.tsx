"use client";

import type { Editor } from "@tiptap/react";
import { FloatingMenu } from "@tiptap/react/menus";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Icon } from "./icons";

const BUTTON =
  "grid size-11 cursor-pointer place-items-center rounded-full border border-muted bg-paper";

/** Bösh qatorda turadigan "+" tugmasi: rasm, kod yoki jadval qöshadi. */
export function InsertMenu({
  editor,
  onPickImage,
}: {
  editor: Editor;
  onPickImage: () => void;
}) {
  const t = useTranslations("admin.editor");
  const [isOpen, setOpen] = useState(false);

  const items = [
    { name: "image", insert: onPickImage },
    {
      name: "code",
      insert: () => editor.chain().focus().setCodeBlock().run(),
    },
    {
      name: "table",
      insert: () =>
        editor
          .chain()
          .focus()
          .insertTable({ rows: 3, cols: 3, withHeaderRow: true })
          .run(),
    },
  ] as const;

  return (
    <FloatingMenu
      editor={editor}
      options={{
        placement: "left",
        // Tugma 44px, yozuv 56px dan boshlanadi: orasida 12px qoladi.
        offset: 12,
        flip: false,
        shift: false,
        onHide: () => setOpen(false),
      }}
      className="relative"
    >
      <button
        type="button"
        aria-label={t("insert")}
        title={t("insert")}
        aria-expanded={isOpen}
        className={BUTTON}
        onClick={() => setOpen(!isOpen)}
      >
        <span className={isOpen ? "rotate-45" : undefined}>
          <Icon name="plus" />
        </span>
      </button>
      {isOpen && (
        <div className="absolute top-0 left-full flex gap-2 bg-paper pl-2">
          {items.map(({ name, insert }) => (
            <button
              key={name}
              type="button"
              aria-label={t(name)}
              title={t(name)}
              className={BUTTON}
              onClick={() => {
                setOpen(false);
                insert();
              }}
            >
              <Icon name={name} />
            </button>
          ))}
        </div>
      )}
    </FloatingMenu>
  );
}
