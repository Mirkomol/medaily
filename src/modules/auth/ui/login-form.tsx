"use client";

import { useLocale, useTranslations } from "next-intl";
import { type FormEvent, useState } from "react";
import { authClient } from "../client";

type Failure = "wrong" | "tooMany" | "failed" | "passkeyFailed";

export function LoginForm() {
  const t = useTranslations("admin.login");
  const locale = useLocale();
  const [failure, setFailure] = useState<Failure | null>(null);
  const [busy, setBusy] = useState(false);

  async function signIn(
    request: () => Promise<{ error: { status: number } | null }>,
    explain: (status: number) => Failure,
  ) {
    setBusy(true);
    setFailure(null);
    try {
      const { error } = await request();
      if (!error) {
        // Töliq yuklash: kirishdan oldin keshlangan sahifalar qolmaydi.
        window.location.assign(`/${locale}/admin`);
        return;
      }
      setFailure(error.status === 429 ? "tooMany" : explain(error.status));
    } catch {
      setFailure("failed");
    }
    setBusy(false);
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    void signIn(
      () =>
        authClient.signIn.email({
          email: String(data.get("email")),
          password: String(data.get("password")),
        }),
      (status) => (status >= 400 && status < 500 ? "wrong" : "failed"),
    );
  }

  return (
    <div className="mt-8 flex flex-col gap-5">
      <form onSubmit={submit} className="flex flex-col gap-5">
        <label>
          {t("email")}
          <input
            className="field"
            name="email"
            type="email"
            autoComplete="username"
            required
          />
        </label>
        <label>
          {t("password")}
          <input
            className="field"
            name="password"
            type="password"
            autoComplete="current-password"
            required
          />
        </label>
        <p role="alert" className="empty:hidden">
          {failure && t(failure)}
        </p>
        <button type="submit" className="button-primary" disabled={busy}>
          {busy ? t("submitting") : t("submit")}
        </button>
      </form>
      <button
        type="button"
        className="button"
        disabled={busy}
        onClick={() =>
          signIn(
            () => authClient.signIn.passkey(),
            () => "passkeyFailed",
          )
        }
      >
        {t("passkey")}
      </button>
    </div>
  );
}
