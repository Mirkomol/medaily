"use client";

import { type Editor, useEditorState } from "@tiptap/react";
import { useTranslations } from "next-intl";
import { type FormEvent, type ReactNode, useState } from "react";
import { Icon } from "./icons";

type Props = { editor: Editor; onPickImage: () => void };

function ToolButton({
  label,
  active,
  onClick,
  children,
}: {
  label: string;
  active?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-pressed={active}
      // Bosilganda matndagi belgilangan joy yöqolmaydi.
      onMouseDown={(event) => event.preventDefault()}
      onClick={onClick}
      className="grid h-11 min-w-0 shrink basis-11 cursor-pointer place-items-center rounded aria-pressed:bg-tint aria-pressed:text-accent"
    >
      {children}
    </button>
  );
}

export function Toolbar({ editor, onPickImage }: Props) {
  const t = useTranslations("admin.editor");
  const [isLinkOpen, setLinkOpen] = useState(false);
  const state = useEditorState({
    editor,
    selector: ({ editor }) => ({
      bold: editor.isActive("bold"),
      italic: editor.isActive("italic"),
      link: editor.isActive("link"),
      heading: editor.isActive("heading"),
      quote: editor.isActive("blockquote"),
      list: editor.isActive("bulletList"),
      code: editor.isActive("codeBlock"),
      table: editor.isActive("table"),
      image: editor.isActive("image"),
      href: (editor.getAttributes("link").href as string | undefined) ?? "",
      alt: (editor.getAttributes("image").alt as string | null) ?? "",
    }),
  });
  const run = () => editor.chain().focus();

  return (
    <div className="sticky top-0 z-10 mt-5 bg-paper py-1">
      <div role="toolbar" aria-label={t("toolbar")} className="-ml-3 flex">
        <ToolButton
          label={t("bold")}
          active={state.bold}
          onClick={() => run().toggleBold().run()}
        >
          <span className="text-lg font-bold">B</span>
        </ToolButton>
        <ToolButton
          label={t("italic")}
          active={state.italic}
          onClick={() => run().toggleItalic().run()}
        >
          <span className="font-serif text-[19px] italic">I</span>
        </ToolButton>
        <ToolButton
          label={t("link")}
          active={state.link}
          onClick={() => setLinkOpen(!isLinkOpen)}
        >
          <Icon name="link" />
        </ToolButton>
        <ToolButton
          label={t("heading")}
          active={state.heading}
          onClick={() => run().toggleHeading({ level: 2 }).run()}
        >
          <span className="text-lg font-semibold">H</span>
        </ToolButton>
        <ToolButton
          label={t("quote")}
          active={state.quote}
          onClick={() => run().toggleBlockquote().run()}
        >
          <Icon name="quote" />
        </ToolButton>
        <ToolButton
          label={t("list")}
          active={state.list}
          onClick={() => run().toggleBulletList().run()}
        >
          <Icon name="list" />
        </ToolButton>
        <ToolButton
          label={t("code")}
          active={state.code}
          onClick={() => run().toggleCodeBlock().run()}
        >
          <Icon name="code" />
        </ToolButton>
        <ToolButton label={t("image")} onClick={onPickImage}>
          <Icon name="image" />
        </ToolButton>
      </div>

      {isLinkOpen && (
        <LinkForm
          editor={editor}
          href={state.href}
          onClose={() => setLinkOpen(false)}
        />
      )}
      {state.image && (
        <label className="mt-2 block">
          {t("imageAlt")}
          <input
            className="field"
            value={state.alt}
            maxLength={300}
            onChange={(event) =>
              editor.commands.updateAttributes("image", {
                alt: event.target.value,
              })
            }
          />
        </label>
      )}
      {state.table && (
        <div className="mt-2 flex flex-wrap gap-2">
          <button
            type="button"
            className="button"
            onClick={() => run().addRowAfter().run()}
          >
            {t("addRow")}
          </button>
          <button
            type="button"
            className="button"
            onClick={() => run().addColumnAfter().run()}
          >
            {t("addColumn")}
          </button>
          <button
            type="button"
            className="button"
            onClick={() => run().deleteTable().run()}
          >
            {t("removeTable")}
          </button>
        </div>
      )}
    </div>
  );
}

function LinkForm({
  editor,
  href,
  onClose,
}: {
  editor: Editor;
  href: string;
  onClose: () => void;
}) {
  const t = useTranslations("admin.editor");
  const [isInvalid, setInvalid] = useState(false);

  function apply(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const typed = String(new FormData(event.currentTarget).get("href")).trim();
    const url = /^[a-z][a-z0-9+.-]*:|^\/|^#/i.test(typed)
      ? typed
      : `https://${typed}`;
    if (
      !/^(https?:\/\/\S+\.\S+|mailto:\S+|tel:\S+|\/(?!\/)\S*|#\S+)$/i.test(url)
    ) {
      setInvalid(true);
      return;
    }

    const chain = editor.chain().focus().extendMarkRange("link");
    // Hech narsa belgilanmagan bölsa, manzilning özi matn böladi.
    if (editor.state.selection.empty && !href) {
      chain
        .insertContent({
          type: "text",
          text: url,
          marks: [{ type: "link", attrs: { href: url } }],
        })
        .run();
    } else {
      chain.setLink({ href: url }).run();
    }
    onClose();
  }

  return (
    <form onSubmit={apply} noValidate className="mt-2">
      <label htmlFor="link-url">{t("linkUrl")}</label>
      <div className="flex flex-wrap items-stretch gap-2">
        <input
          id="link-url"
          name="href"
          type="text"
          inputMode="url"
          className="field flex-1 basis-60"
          defaultValue={href}
          aria-invalid={isInvalid}
          aria-describedby="link-error"
          // biome-ignore lint/a11y/noAutofocus: maydon foydalanuvchi tugmani bosganda ochiladi
          autoFocus
          onKeyDown={(event) => {
            if (event.key !== "Escape") return;
            onClose();
            editor.commands.focus();
          }}
        />
        <button type="submit" className="button mt-1">
          {t("linkApply")}
        </button>
        {href && (
          <button
            type="button"
            className="button mt-1"
            onClick={() => {
              editor.chain().focus().extendMarkRange("link").unsetLink().run();
              onClose();
            }}
          >
            {t("linkRemove")}
          </button>
        )}
      </div>
      <p id="link-error" role="alert" className="mt-1 empty:hidden">
        {isInvalid && t("linkInvalid")}
      </p>
    </form>
  );
}
