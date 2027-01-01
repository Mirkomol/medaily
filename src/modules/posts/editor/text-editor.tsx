"use client";

import type { Editor, JSONContent } from "@tiptap/core";
import { Placeholder } from "@tiptap/extensions";
import { EditorContent, useEditor } from "@tiptap/react";
import { useTranslations } from "next-intl";
import { type ChangeEvent, useRef, useState } from "react";
import {
  IMAGE_TYPES,
  type UploadError,
  uploadImage,
} from "@/modules/media/upload";
import type { Locale } from "@/shared/i18n/locales";
import { postExtensions } from "../content/extensions";
import { InsertMenu } from "./insert-menu";
import { Toolbar } from "./toolbar";

type Props = {
  language: Locale;
  title: string;
  content: JSONContent;
  onTitle: (title: string) => void;
  onContent: (content: JSONContent) => void;
};

const imagesIn = (data: DataTransfer | null) =>
  [...(data?.files ?? [])].filter((file) => file.type.startsWith("image/"));

export function TextEditor({
  language,
  title,
  content,
  onTitle,
  onContent,
}: Props) {
  const t = useTranslations("admin.editor");
  const fileInput = useRef<HTMLInputElement>(null);
  const [uploads, setUploads] = useState(0);
  const [uploadError, setUploadError] = useState<UploadError | null>(null);

  async function insertImages(editor: Editor, files: File[], at?: number) {
    let position = at;
    for (const file of files) {
      setUploadError(null);
      setUploads((count) => count + 1);
      const result = await uploadImage(file);
      setUploads((count) => count - 1);
      if (editor.isDestroyed) return;
      if ("error" in result) {
        setUploadError(result.error);
        continue;
      }
      const { src, width, height } = result.image;
      const node = { type: "image", attrs: { src, width, height } };
      if (position === undefined) {
        editor.chain().focus().insertContent(node).run();
      } else {
        // Yuklash paytida matn qisqargan bölishi mumkin.
        position = Math.min(position, editor.state.doc.content.size);
        editor.chain().focus().insertContentAt(position, node).run();
        position += 1;
      }
    }
  }

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      ...postExtensions,
      Placeholder.configure({ placeholder: t("placeholder") }),
    ],
    content,
    editorProps: {
      attributes: {
        class: "prose prose-editor",
        role: "textbox",
        "aria-multiline": "true",
        "aria-label": t("body"),
        lang: language,
      },
      handlePaste: (_view, event) => {
        // Word matn bilan birga uning rasmini ham beradi: unda matn kerak.
        if (event.clipboardData?.types.includes("text/plain")) return false;
        const files = imagesIn(event.clipboardData);
        if (!editor || files.length === 0) return false;
        void insertImages(editor, files);
        return true;
      },
      handleDrop: (view, event, _slice, moved) => {
        const files = moved ? [] : imagesIn(event.dataTransfer);
        if (!editor || files.length === 0) return false;
        event.preventDefault();
        const at = view.posAtCoords({
          left: event.clientX,
          top: event.clientY,
        });
        void insertImages(editor, files, at?.pos);
        return true;
      },
    },
    onUpdate: ({ editor }) => onContent(editor.getJSON()),
  });

  function pickFiles(event: ChangeEvent<HTMLInputElement>) {
    const files = [...(event.target.files ?? [])];
    event.target.value = "";
    if (editor) void insertImages(editor, files);
  }

  return (
    <>
      {editor && (
        <Toolbar
          editor={editor}
          onPickImage={() => fileInput.current?.click()}
        />
      )}
      <input
        ref={fileInput}
        type="file"
        accept={IMAGE_TYPES}
        multiple
        hidden
        onChange={pickFiles}
      />
      <p role="status" className="mt-2 text-muted empty:hidden">
        {uploads > 0 && t("uploading")}
      </p>
      <p role="alert" className="mt-2 empty:hidden">
        {uploadError && t(`errors.${uploadError}`)}
      </p>

      <textarea
        aria-label={t("title")}
        placeholder={t("title")}
        lang={language}
        rows={1}
        maxLength={300}
        value={title}
        onChange={(event) => onTitle(event.target.value.replace(/\n/g, " "))}
        onKeyDown={(event) => {
          if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
          event.preventDefault();
          // `commands.focus` bir kadr kechikadi va birinchi harf sarlavhaga
          // tushib qoladi, shuning uchun fokus darhol beriladi.
          editor?.commands.setTextSelection(0);
          editor?.view.focus();
        }}
        className="mt-9 mb-5 block pb-2 field-sizing-content w-full resize-none font-serif text-[clamp(31px,5vw,48px)] leading-[1.12] font-semibold tracking-[-0.025em] text-balance outline-none placeholder:text-muted"
      />
      {editor && (
        <InsertMenu
          editor={editor}
          onPickImage={() => fileInput.current?.click()}
        />
      )}
      <EditorContent editor={editor} />
    </>
  );
}
