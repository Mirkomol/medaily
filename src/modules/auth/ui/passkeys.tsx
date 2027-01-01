"use client";

import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { formatDate } from "@/shared/i18n/format-date";
import { authClient } from "../client";

export function Passkeys() {
  const t = useTranslations("admin.security");
  const locale = useLocale();
  const { data: passkeys, refetch } = authClient.useListPasskeys();
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function add() {
    setBusy(true);
    setMessage("");
    const { error } = await authClient.passkey.addPasskey({
      name: navigator.platform || undefined,
    });
    if (error) {
      const notFresh = "code" in error && error.code === "SESSION_NOT_FRESH";
      setMessage(t(notFresh ? "notFresh" : "failed"));
    }
    await refetch();
    setBusy(false);
  }

  async function remove(id: string) {
    if (!window.confirm(t("removeConfirm"))) return;
    const { error } = await authClient.passkey.deletePasskey({ id });
    setMessage(error ? t("removeFailed") : "");
    await refetch();
  }

  return (
    <div className="mt-8">
      <button
        type="button"
        className="button-primary"
        onClick={add}
        disabled={busy}
      >
        {busy ? t("adding") : t("add")}
      </button>
      <p role="alert" className="mt-4 empty:hidden">
        {message}
      </p>
      {passkeys?.length === 0 && (
        <p className="mt-8 text-muted">{t("empty")}</p>
      )}
      <ul className="mt-6">
        {passkeys?.map((passkey) => (
          <li
            key={passkey.id}
            className="flex items-center justify-between gap-4 border-b border-line py-4"
          >
            <div>
              <p className="font-semibold">{passkey.name || t("unnamed")}</p>
              {passkey.createdAt && (
                <p className="text-muted">
                  {t("added", {
                    date: formatDate(new Date(passkey.createdAt), locale),
                  })}
                </p>
              )}
            </div>
            <button
              type="button"
              className="button"
              onClick={() => remove(passkey.id)}
            >
              {t("remove")}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
