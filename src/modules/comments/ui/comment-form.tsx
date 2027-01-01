"use client";

import { type FormEvent, useRef, useState, useTransition } from "react";
import { type AddCommentResult, addCommentAction } from "../actions";
import { MAX_NAME_LENGTH, MAX_TEXT_LENGTH } from "../limits";

type Failure = Extract<AddCommentResult, { ok: false }>["error"] | "failed";

type Labels = Record<
  "name" | "text" | "submit" | "sending" | "note" | "sent" | Failure,
  string
>;

export function CommentForm({
  translationId,
  labels,
}: {
  translationId: number;
  labels: Labels;
}) {
  const [status, setStatus] = useState<Failure | "sent" | null>(null);
  const [isPending, startTransition] = useTransition();
  const isJustSent = useRef(false);

  // `action={...}` emas: aloqa uzilsa, yozilgan matn formada qolishi kerak.
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isPending) return;
    const data = new FormData(event.currentTarget);
    startTransition(async () => {
      const result = await addCommentAction({
        translationId,
        name: String(data.get("name")),
        text: String(data.get("text")),
        website: String(data.get("website")),
      }).catch(() => ({ ok: false, error: "failed" }) as const);
      isJustSent.current = result.ok;
      setStatus(result.ok ? "sent" : result.error);
    });
  }

  if (status === "sent") {
    return (
      <p
        role="status"
        tabIndex={-1}
        // Bosilgan tugma yöqoldi: fokus xabarga ötadi, u ovoz chiqarib öqiladi.
        // Faqat bir marta: Next.js saqlab qöygan sahifaga qaytilganda ham `ref`
        // chaqiriladi, sahifa esa sakrab ketmasligi kerak.
        ref={(element) => {
          if (!element || !isJustSent.current) return;
          isJustSent.current = false;
          element.focus();
        }}
        className="mt-10 rounded-md bg-tint p-5"
      >
        {labels.sent}
      </p>
    );
  }

  return (
    <form onSubmit={submit} className="mt-10 flex flex-col gap-4.5">
      <label>
        {labels.name}
        <input
          className="field max-w-80"
          name="name"
          autoComplete="name"
          maxLength={MAX_NAME_LENGTH}
          required
        />
      </label>
      <label>
        {labels.text}
        <textarea
          className="field min-h-32 resize-y"
          name="text"
          rows={4}
          maxLength={MAX_TEXT_LENGTH}
          required
        />
      </label>
      {/* Spam tuzog'i: odamga ham, ekran öquvchi dasturga ham körinmaydi. */}
      <div hidden>
        <input name="website" tabIndex={-1} autoComplete="off" />
      </div>
      <p role="alert" className="empty:hidden">
        {status && labels[status]}
      </p>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
        <button type="submit" className="button-primary" disabled={isPending}>
          {isPending ? labels.sending : labels.submit}
        </button>
        <span className="text-[15px] text-muted">{labels.note}</span>
      </div>
    </form>
  );
}
