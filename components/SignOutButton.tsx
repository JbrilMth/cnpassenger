"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { authClient } from "@/lib/auth/client";
import {
  DEFAULT_LOCALE,
  localizePublicPath,
  type Locale,
} from "@/lib/i18n/config";
import { getMessages } from "@/lib/i18n/messages";

export function SignOutButton({
  className,
  locale = DEFAULT_LOCALE,
}: {
  className?: string;
  locale?: Locale;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const t = getMessages(locale).auth;

  async function handleSignOut() {
    setBusy(true);
    try {
      await authClient.signOut();
    } finally {
      router.push(localizePublicPath("/", locale));
      router.refresh();
    }
  }

  return (
    <button
      type="button"
      onClick={handleSignOut}
      disabled={busy}
      className={
        className ??
        "rounded-md border border-[#D4CEC2] bg-white px-3 py-1.5 text-sm font-medium text-[#142D3B] transition-colors hover:bg-[#F3F0EA] disabled:opacity-60"
      }
    >
      {busy ? t.signingOut : t.signOut}
    </button>
  );
}
