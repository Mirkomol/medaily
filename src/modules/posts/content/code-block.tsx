"use client";

import { type ReactNode, useEffect, useRef, useState } from "react";

export function CodeBlock({
  language,
  labels,
  children,
}: {
  language: string | null;
  labels: { copy: string; copied: string };
  children?: ReactNode;
}) {
  const code = useRef<HTMLPreElement>(null);
  const [isCopied, setCopied] = useState(false);

  useEffect(() => {
    if (!isCopied) return;
    const timer = setTimeout(() => setCopied(false), 1600);
    return () => clearTimeout(timer);
  }, [isCopied]);

  async function copy() {
    if (!code.current) return;
    try {
      await navigator.clipboard.writeText(code.current.textContent);
      setCopied(true);
    } catch {
      // Brauzer ruxsat bermasa (masalan, http manzilda), matn belgilab beriladi.
      getSelection()?.selectAllChildren(code.current);
    }
  }

  return (
    <div className="code-block">
      <div className="flex min-h-11 items-center justify-between px-5 font-sans text-[15px]">
        <span className="text-muted">{language}</span>
        <button
          type="button"
          onClick={copy}
          className="min-h-11 cursor-pointer font-semibold text-accent"
        >
          <span aria-live="polite">
            {isCopied ? labels.copied : labels.copy}
          </span>
        </button>
      </div>
      <pre ref={code}>
        <code>{children}</code>
      </pre>
    </div>
  );
}
