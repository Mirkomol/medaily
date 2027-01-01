"use client";

import { useLayoutEffect } from "react";
import { THEME_KEY } from "./theme";

/** 404 sahifasini brauzer chizadi va u yerda themeScript ishlamaydi. */
function restoreTheme() {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === "light" || saved === "dark") {
      document.documentElement.dataset.theme = saved;
    }
  } catch {
    // Xotira yopiq: tizim rejimi qoladi.
  }
}

function toggleTheme() {
  const root = document.documentElement;
  const current =
    root.dataset.theme ??
    (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
  const next = current === "dark" ? "light" : "dark";

  root.dataset.theme = next;
  try {
    localStorage.setItem(THEME_KEY, next);
  } catch {
    // Xotira yopiq bölsa, tanlov faqat shu sahifada amal qiladi.
  }
}

export function ThemeToggle({ label }: { label: string }) {
  useLayoutEffect(restoreTheme, []);

  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={toggleTheme}
      className="grid size-11 cursor-pointer place-items-center"
    >
      <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
        <circle
          cx="10"
          cy="10"
          r="6.5"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
        />
        <path d="M10 3.5a6.5 6.5 0 0 1 0 13z" fill="currentColor" />
      </svg>
    </button>
  );
}
