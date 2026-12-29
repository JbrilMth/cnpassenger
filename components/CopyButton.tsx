"use client";

import { Check, Copy } from "lucide-react";
import { useState } from "react";

export function CopyButton({
  value,
  label,
}: {
  value: string;
  label?: string;
}) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API unavailable
    }
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      aria-live="polite"
      className="inline-flex min-h-[30px] cursor-pointer items-center gap-1.5 rounded-md border border-border-strong bg-surface px-2.5 py-1 text-xs font-medium text-ink transition-colors duration-150 hover:bg-surface-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
    >
      {copied ? (
        <>
          <Check className="h-3.5 w-3.5 text-success-text" aria-hidden="true" />
          <span className="text-success-text">Copied</span>
        </>
      ) : (
        <>
          <Copy className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
          <span>{label ? `Copy ${label}` : "Copy"}</span>
        </>
      )}
    </button>
  );
}
