"use client";

import { type ReactNode, useSyncExternalStore } from "react";

const subscribe = () => () => {};

/**
 * HTML brauzerga React ulanishidan oldin yetib keladi. Shu oraliqda bosilgan
 * tugma ishlamaydi, yozilgan matn esa bazadagisi bilan qöshilib ketadi, shuning
 * uchun ichidagi tugma va maydonlar ulanish tugaguncha bloklangan turadi.
 *
 * Layout va sahifa alohida ulanadi: bu komponent tugma bilan bitta faylda
 * (layout yoki sahifada) turadi, aks holda tugma vaqtidan oldin ochiladi.
 */
export function ReadyGate({ children }: { children: ReactNode }) {
  const isReady = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  return (
    <fieldset role="presentation" disabled={!isReady} className="contents">
      {children}
    </fieldset>
  );
}
