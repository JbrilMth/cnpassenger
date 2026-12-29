import { Suspense } from "react";
import { PublicHeader } from "@/components/PublicHeader";
import {
  getAuthContext,
  getPublicHeaderStateFromContext,
} from "@/lib/auth/session";
import { DEFAULT_LOCALE, type Locale } from "@/lib/i18n/config";
import { getMessages } from "@/lib/i18n/messages";

async function DynamicPublicHeader({ locale }: { locale: Locale }) {
  const ctx = await getAuthContext();
  const state = getPublicHeaderStateFromContext(ctx);
  const t = getMessages(locale).nav;
  const localizedLabel = state.workspaceHref ? t.myAccount : null;

  return (
    <PublicHeader
      workspaceHref={state.workspaceHref}
      workspaceLabel={localizedLabel}
      locale={locale}
    />
  );
}

export function PublicSiteHeader({
  locale = DEFAULT_LOCALE,
}: {
  locale?: Locale;
}) {
  return (
    <Suspense fallback={<PublicHeader locale={locale} />}>
      <DynamicPublicHeader locale={locale} />
    </Suspense>
  );
}
