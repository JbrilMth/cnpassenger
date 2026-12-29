"use client";

import Link from "next/link";
import { PublicHeader } from "@/components/PublicHeader";
import { buttonClass } from "@/components/ui/primitives";
import {
  DEFAULT_LOCALE,
  localizePublicPath,
  type Locale,
} from "@/lib/i18n/config";
import { getMessages } from "@/lib/i18n/messages";

export function PublicErrorView({
  locale = DEFAULT_LOCALE,
  onReset,
}: {
  locale?: Locale;
  onReset: () => void;
}) {
  const t = getMessages(locale).errorsPage;

  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      <PublicHeader locale={locale} />
      <main className="flex flex-1 items-center justify-center px-5 py-16 sm:px-6">
        <div className="w-full max-w-lg rounded-xl border border-border bg-surface p-7 text-center sm:p-10">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">
            {t.errorEyebrow}
          </p>
          <h1 className="mt-2.5 text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
            {t.errorHeading}
          </h1>
          <p className="mt-3 text-base leading-7 text-ink-muted">
            {t.errorBody}
          </p>

          <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
            <button
              type="button"
              onClick={onReset}
              className={buttonClass({ variant: "primary", size: "md" })}
            >
              {t.tryAgain}
            </button>
            <Link
              href={localizePublicPath("/", locale)}
              className={buttonClass({ variant: "secondary", size: "md" })}
            >
              {t.backHome}
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
