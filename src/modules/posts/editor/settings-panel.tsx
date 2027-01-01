"use client";

import { useTranslations } from "next-intl";
import { type ChangeEvent, useId, useState } from "react";
import { IMAGE_TYPES, uploadImage } from "@/modules/media/upload";
import { mediaSrc } from "@/modules/media/url";
import type { Locale } from "@/shared/i18n/locales";
import type { ErrorCode, Schedule } from "./post-editor";

type Props = {
  language: Locale;
  isWritten: boolean;
  isPublished: boolean;
  slug: string | null;
  excerpt: string;
  tagId: number | null;
  tags: { id: number; name: string }[];
  coverKey: string | null;
  schedule: Schedule;
  onSlug: (slug: string) => Promise<string | null>;
  onExcerpt: (excerpt: string) => void;
  onTag: (tagId: number | null) => void;
  onCover: (key: string | null) => void;
  onSchedule: (schedule: Schedule) => void;
  onUnpublish: () => void;
  onDelete: () => void;
  onError: (error: ErrorCode) => void;
};

export function SettingsPanel(props: Props) {
  const t = useTranslations("admin.editor");
  const id = useId();
  const { language, schedule, coverKey } = props;
  const [isUploading, setUploading] = useState(false);

  async function pickCover(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setUploading(true);
    const result = await uploadImage(file);
    setUploading(false);
    if ("error" in result) props.onError(result.error);
    else props.onCover(result.image.key);
  }

  return (
    <aside
      aria-label={t("settings")}
      className="flex flex-[1_1_320px] flex-col gap-5.5 bg-tint px-6 py-8"
    >
      {props.isWritten && (
        <>
          <SlugField
            key={`${language}-${props.slug}`}
            language={language}
            slug={props.slug}
            isPublished={props.isPublished}
            onSlug={props.onSlug}
          />
          <div>
            <label htmlFor={`${id}-excerpt`}>{t("excerpt")}</label>
            <textarea
              id={`${id}-excerpt`}
              lang={language}
              rows={4}
              maxLength={1000}
              className="field resize-y"
              value={props.excerpt}
              onChange={(event) => props.onExcerpt(event.target.value)}
            />
          </div>
          <div>
            <label htmlFor={`${id}-when`}>{t("when")}</label>
            <select
              id={`${id}-when`}
              className="field"
              value={schedule.kind}
              onChange={(event) =>
                props.onSchedule({
                  ...schedule,
                  kind: event.target.value as Schedule["kind"],
                })
              }
            >
              {props.isPublished && (
                <option value="keep">{t("whenKeep")}</option>
              )}
              <option value="now">{t("whenNow")}</option>
              <option value="pick">{t("whenPick")}</option>
            </select>
            {schedule.kind === "pick" && (
              <input
                type="datetime-local"
                aria-label={t("whenDate")}
                className="field mt-2"
                value={schedule.date}
                onChange={(event) =>
                  props.onSchedule({ kind: "pick", date: event.target.value })
                }
              />
            )}
          </div>
        </>
      )}
      <div>
        <label htmlFor={`${id}-tag`}>{t("tag")}</label>
        <select
          id={`${id}-tag`}
          className="field"
          value={props.tagId ?? ""}
          onChange={(event) => props.onTag(Number(event.target.value) || null)}
        >
          <option value="">{t("noTag")}</option>
          {props.tags.map((tag) => (
            <option key={tag.id} value={tag.id}>
              {tag.name}
            </option>
          ))}
        </select>
      </div>
      <div>
        <p>{t("cover")}</p>
        <label className="mt-1 grid aspect-3/2 cursor-pointer place-items-center overflow-hidden rounded bg-paper text-muted focus-within:outline-2 focus-within:outline-accent">
          {coverKey ? (
            // biome-ignore lint/performance/noImgElement: ölchamlar yuklash paytida tayyorlangan
            <img
              src={mediaSrc(coverKey)}
              alt={t("cover")}
              className="size-full object-cover"
            />
          ) : (
            <span>{isUploading ? t("uploading") : t("coverAdd")}</span>
          )}
          <input
            type="file"
            accept={IMAGE_TYPES}
            className="sr-only"
            aria-label={t("coverAdd")}
            onChange={pickCover}
          />
        </label>
        {coverKey && (
          <button
            type="button"
            className="mt-1 cursor-pointer py-2.5 underline underline-offset-4"
            onClick={() => props.onCover(null)}
          >
            {t("coverRemove")}
          </button>
        )}
      </div>
      <div className="flex flex-col items-start gap-1 border-t border-line pt-4">
        {props.isPublished && (
          <button
            type="button"
            className="cursor-pointer py-2.5 underline underline-offset-4"
            onClick={props.onUnpublish}
          >
            {t("unpublish")}
          </button>
        )}
        <button
          type="button"
          className="cursor-pointer py-2.5 underline underline-offset-4"
          onClick={props.onDelete}
        >
          {t("delete")}
        </button>
      </div>
    </aside>
  );
}

/** Havola har bir harfda emas, maydondan chiqilganda saqlanadi. */
function SlugField({
  language,
  slug,
  isPublished,
  onSlug,
}: Pick<Props, "language" | "slug" | "isPublished" | "onSlug">) {
  const t = useTranslations("admin.editor");
  const id = useId();
  const [value, setValue] = useState(slug ?? "");

  async function commit() {
    if (value.trim() === (slug ?? "")) return;
    const saved = value.trim() ? await onSlug(value) : null;
    setValue(saved ?? slug ?? "");
  }

  return (
    <div>
      <label htmlFor={id}>{t("slug")}</label>
      <div className="field flex focus-within:outline-2 focus-within:outline-offset-3 focus-within:outline-accent">
        <span className="text-muted">/{language}/</span>
        <input
          id={id}
          className="min-w-0 flex-1 outline-none"
          value={value}
          aria-describedby={`${id}-hint`}
          onChange={(event) => setValue(event.target.value)}
          onBlur={commit}
          onKeyDown={(event) => {
            if (event.key === "Enter") event.currentTarget.blur();
          }}
        />
      </div>
      <p id={`${id}-hint`} className="mt-1 text-[15px] text-muted empty:hidden">
        {!slug ? t("slugAuto") : isPublished && t("slugHint")}
      </p>
    </div>
  );
}
