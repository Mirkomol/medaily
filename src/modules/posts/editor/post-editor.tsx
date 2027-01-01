"use client";

import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { formatDate } from "@/shared/i18n/format-date";
import { type Locale, locales } from "@/shared/i18n/locales";
import { Link, useRouter } from "@/shared/i18n/navigation";
import {
  changeSlugAction,
  deletePostAction,
  publishAction,
  saveDraftAction,
  setCoverAction,
  setTagAction,
  unpublishAction,
} from "../actions";
import { emptyDocument } from "../content/document";
import type { Draft, EditorPost, EditorTranslation } from "../repository";
import { Autosaver, type SaveStatus } from "./autosaver";
import { Icon } from "./icons";
import { SettingsPanel } from "./settings-panel";
import { TextEditor } from "./text-editor";

type Translation = Omit<EditorTranslation, "version" | "locale">;
type Translations = Partial<Record<Locale, Translation>>;

const ERROR_CODES = [
  "signedOut",
  "invalid",
  "conflict",
  "notFound",
  "titleEmpty",
  "bodyEmpty",
  "slugTaken",
  "slugEmpty",
  "dateEmpty",
  "notSaved",
  "tooLarge",
  "unsupported",
  "failed",
] as const;
export type ErrorCode = (typeof ERROR_CODES)[number];

/** `date` brauzer soat mintaqasidagi `datetime-local` qiymati. */
export type Schedule = { kind: "keep" | "now" | "pick"; date: string };

const blank: Translation = {
  slug: null,
  title: "",
  excerpt: "",
  content: emptyDocument,
  publishedAt: null,
  changed: false,
};

const toDraft = ({ title, excerpt, content }: Translation): Draft => ({
  title,
  excerpt,
  content,
});

type Props = { post: EditorPost; tags: { id: number; name: string }[] };

export function PostEditor({ post, tags }: Props) {
  const t = useTranslations("admin.editor");
  const languageName = useTranslations("admin.languages");
  const router = useRouter();
  const interfaceLocale = useLocale();

  const [translations, setTranslations] = useState<Translations>(() =>
    post.translations.length === 0
      ? { [interfaceLocale]: blank }
      : Object.fromEntries(
          post.translations.map((item) => [item.locale, item]),
        ),
  );
  // Rasm yuklash kabi kechikkan amallar ham eng yangi matnni körishi kerak.
  const latest = useRef(translations);
  const [language, setLanguage] = useState<Locale>(
    () =>
      post.translations.find((item) => item.locale === interfaceLocale)
        ?.locale ??
      post.translations[0]?.locale ??
      interfaceLocale,
  );
  const [statuses, setStatuses] = useState<Partial<Record<Locale, SaveStatus>>>(
    {},
  );
  const [savers] = useState(
    () =>
      Object.fromEntries(
        locales.map((locale) => [
          locale,
          new Autosaver<Draft>({
            version:
              post.translations.find((item) => item.locale === locale)
                ?.version ?? 0,
            save: ({ content, ...draft }, version) =>
              saveDraftAction({
                key: { postId: post.id, locale },
                version,
                // ProseMirror atributlari prototipsiz obyekt: React ularni
                // serverga yubormaydi, shuning uchun oddiy nusxa olinadi.
                draft: { ...draft, content: structuredClone(content) },
              }),
            onStatus: (status) =>
              setStatuses((current) => ({ ...current, [locale]: status })),
          }),
        ]),
      ) as Record<Locale, Autosaver<Draft>>,
  );

  const [coverKey, setCoverKey] = useState(post.coverKey);
  const [tagId, setTagId] = useState(post.tagId);
  const [schedules, setSchedules] = useState<Partial<Record<Locale, Schedule>>>(
    {},
  );
  const [isPanelOpen, setPanelOpen] = useState(true);
  const [isPublishing, setPublishing] = useState(false);
  const [error, setError] = useState<ErrorCode | null>(null);

  const current = translations[language];
  const saver = savers[language];
  const status = statuses[language] ?? saver.status;
  const schedule = schedules[language] ?? {
    kind: current?.publishedAt ? "keep" : "now",
    date: "",
  };
  const isScheduled = current?.publishedAt
    ? current.publishedAt > new Date()
    : false;

  useEffect(() => {
    const all = Object.values(savers);
    const flushAll = () => {
      for (const item of all) void item.flush();
    };
    const warn = (event: BeforeUnloadEvent) => {
      if (!all.some((item) => item.hasUnsaved)) return;
      flushAll();
      event.preventDefault();
    };
    const onHide = () => {
      if (document.visibilityState === "hidden") flushAll();
    };
    window.addEventListener("beforeunload", warn);
    document.addEventListener("visibilitychange", onHide);
    return () => {
      window.removeEventListener("beforeunload", warn);
      document.removeEventListener("visibilitychange", onHide);
      // Boshqa sahifaga ötilganda oxirgi harflar ham saqlanadi.
      flushAll();
    };
  }, [savers]);

  function patch(locale: Locale, change: Partial<Translation>) {
    const translation = latest.current[locale];
    if (!translation) return;
    latest.current = {
      ...latest.current,
      [locale]: { ...translation, ...change },
    };
    setTranslations(latest.current);
  }

  function edit(locale: Locale, change: Partial<Draft>) {
    patch(locale, { ...change, changed: true });
    const translation = latest.current[locale];
    if (translation) savers[locale].change(toDraft(translation));
  }

  function startTranslation(source?: Translation) {
    latest.current = {
      ...latest.current,
      [language]: { ...blank, ...(source && toDraft(source)) },
    };
    setTranslations(latest.current);
    if (source) savers[language].change(toDraft(source));
  }

  /** Action natijasini qaytaradi; xato bölsa, xabarini körsatib `null`. */
  async function attempt<Result extends { ok: boolean }>(
    action: () => Promise<Result>,
  ): Promise<Extract<Result, { ok: true }> | null> {
    setError(null);
    try {
      const result = await action();
      if (result.ok) return result as Extract<Result, { ok: true }>;
      const code = "error" in result ? result.error : null;
      setError(ERROR_CODES.find((item) => item === code) ?? "failed");
    } catch {
      setError("failed");
    }
    return null;
  }

  async function publish() {
    if (schedule.kind === "pick" && !schedule.date) {
      setError("dateEmpty");
      return;
    }
    const publishedAt = {
      keep: null,
      now: "now" as const,
      pick: new Date(schedule.date),
    }[schedule.kind];

    setPublishing(true);
    const target = language;
    if (current && saver.version === 0) saver.change(toDraft(current));
    if (await saver.flush()) {
      const version = saver.version;
      const result = await attempt(() =>
        publishAction({
          key: { postId: post.id, locale: target },
          version,
          publishedAt,
        }),
      );
      if (result) {
        patch(target, {
          slug: result.slug,
          publishedAt: result.publishedAt,
          // Nashr paytida yozilgan harflar hali saytda yöq.
          changed: saver.hasUnsaved || saver.version !== version,
        });
        setSchedules(({ [target]: _used, ...rest }) => rest);
      }
    } else {
      setError("notSaved");
    }
    setPublishing(false);
  }

  async function unpublish() {
    if (!window.confirm(t("unpublishConfirm"))) return;
    const target = language;
    const key = { postId: post.id, locale: target };
    if (await attempt(() => unpublishAction(key))) {
      patch(target, { publishedAt: null, changed: false });
      setSchedules(({ [target]: _used, ...rest }) => rest);
    }
  }

  async function remove() {
    if (!window.confirm(t("deleteConfirm"))) return;
    if (await attempt(() => deletePostAction(post.id))) {
      for (const item of Object.values(savers)) item.stop();
      router.replace("/admin");
    }
  }

  async function changeSlug(text: string) {
    const target = language;
    if (!(await saver.flush()) || saver.version === 0) {
      setError("notSaved");
      return null;
    }
    const result = await attempt(() =>
      changeSlugAction({
        key: { postId: post.id, locale: target },
        slug: text,
      }),
    );
    if (result) patch(target, { slug: result.slug });
    return result?.slug ?? null;
  }

  async function changeTag(next: number | null) {
    const previous = tagId;
    setTagId(next);
    const saved = await attempt(() =>
      setTagAction({ postId: post.id, tagId: next }),
    );
    if (!saved) setTagId(previous);
  }

  async function changeCover(next: string | null) {
    const previous = coverKey;
    setCoverKey(next);
    const saved = await attempt(() =>
      setCoverAction({ postId: post.id, key: next }),
    );
    if (!saved) setCoverKey(previous);
  }

  const canPublish =
    current && !isPublishing && (current.changed || schedule.kind !== "keep");

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-b border-line px-6 py-3">
        <div className="flex flex-wrap items-center gap-x-5">
          <Link href="/admin" className="flex items-center gap-1.5 py-2.5">
            <Icon name="back" />
            {t("back")}
          </Link>
          <span role="status" className="text-muted">
            {current && t(`status.${status}`)}
          </span>
          {status === "signedOut" && (
            <Link
              href="/admin/login"
              target="_blank"
              className="py-2.5 text-accent underline underline-offset-4"
            >
              {t("signInAgain")}
            </Link>
          )}
          {status === "conflict" && (
            <button
              type="button"
              className="cursor-pointer py-2.5 text-accent underline underline-offset-4"
              onClick={() => {
                if (!window.confirm(t("reloadConfirm"))) return;
                for (const item of Object.values(savers)) item.stop();
                window.location.reload();
              }}
            >
              {t("reload")}
            </button>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <button
            type="button"
            aria-expanded={isPanelOpen}
            className="min-h-11 cursor-pointer px-3.5"
            onClick={() => setPanelOpen(!isPanelOpen)}
          >
            {t("settings")}
          </button>
          <button
            type="button"
            className="min-h-11 cursor-pointer px-3.5 disabled:cursor-default disabled:opacity-55"
            disabled={!current}
            onClick={async () => {
              if ((await saver.flush()) && saver.version > 0) {
                router.push(`/admin/posts/${post.id}/preview/${language}`);
              } else {
                setError("notSaved");
              }
            }}
          >
            {t("preview")}
          </button>
          <button
            type="button"
            className="button-primary"
            disabled={!canPublish}
            onClick={publish}
          >
            {isPublishing
              ? t("publishing")
              : current?.publishedAt
                ? t("update")
                : t("publish")}
          </button>
        </div>
        <p role="alert" className="w-full empty:hidden">
          {error && t(`errors.${error}`)}
        </p>
      </header>

      <div className="flex flex-1 flex-wrap items-stretch">
        <main
          id="content"
          tabIndex={-1}
          className="min-w-0 flex-[999_1_560px] px-6 pt-6 pb-16 outline-none"
        >
          <div className="mx-auto max-w-[680px]">
            {/* biome-ignore lint/a11y/useSemanticElements: tugmalar guruhi, forma maydoni emas */}
            <div
              role="group"
              aria-label={t("language")}
              className="flex flex-wrap gap-x-6"
            >
              {locales.map((locale) => (
                <button
                  key={locale}
                  type="button"
                  aria-pressed={locale === language}
                  onClick={() => {
                    setError(null);
                    setLanguage(locale);
                  }}
                  className="min-h-11 cursor-pointer text-muted aria-pressed:font-semibold aria-pressed:text-ink aria-pressed:shadow-[inset_0_-2px_var(--accent)]"
                >
                  {translations[locale]
                    ? languageName(locale)
                    : t("notWritten", { language: languageName(locale) })}
                </button>
              ))}
            </div>

            {current?.publishedAt && (
              <p className="mt-4 text-muted">
                {t(isScheduled ? "scheduledAt" : "publishedAt", {
                  date: formatDate(current.publishedAt, interfaceLocale, {
                    time: true,
                  }),
                })}{" "}
                {!isScheduled && (
                  <Link
                    href={`/posts/${current.slug}`}
                    locale={language}
                    target="_blank"
                    className="text-accent underline underline-offset-4"
                  >
                    {t("openPost")}
                  </Link>
                )}
              </p>
            )}

            {current ? (
              <TextEditor
                key={language}
                language={language}
                title={current.title}
                content={current.content}
                onTitle={(title) => edit(language, { title })}
                onContent={(content) => edit(language, { content })}
              />
            ) : (
              <div className="mt-9">
                <h1 className="font-serif text-[34px] leading-tight font-semibold tracking-[-0.02em]">
                  {t("emptyTitle", { language: languageName(language) })}
                </h1>
                <p className="mt-4 font-serif text-xl">{t("emptyText")}</p>
                <div className="mt-6 flex flex-wrap gap-3">
                  <button
                    type="button"
                    className="button-primary"
                    onClick={() => startTranslation()}
                  >
                    {t("startEmpty")}
                  </button>
                  {locales.map((locale) => {
                    const source = translations[locale];
                    if (!source) return null;
                    return (
                      <button
                        key={locale}
                        type="button"
                        className="button"
                        onClick={() => startTranslation(source)}
                      >
                        {t("copyFrom", { language: languageName(locale) })}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </main>

        {isPanelOpen && (
          <SettingsPanel
            language={language}
            isWritten={Boolean(current)}
            isPublished={Boolean(current?.publishedAt)}
            slug={current?.slug ?? null}
            excerpt={current?.excerpt ?? ""}
            tagId={tagId}
            tags={tags}
            coverKey={coverKey}
            schedule={schedule}
            onSlug={changeSlug}
            onExcerpt={(excerpt) => edit(language, { excerpt })}
            onTag={changeTag}
            onCover={changeCover}
            onSchedule={(next) =>
              setSchedules((all) => ({ ...all, [language]: next }))
            }
            onUnpublish={unpublish}
            onDelete={remove}
            onError={setError}
          />
        )}
      </div>
    </div>
  );
}
