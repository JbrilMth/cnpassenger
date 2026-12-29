import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { PublicFooter } from "@/components/PublicFooter";
import { PublicSiteHeader } from "@/components/PublicHeaderServer";
import {
  PublicRouteChecker,
  type RouteCheckerViewerRole,
} from "@/components/PublicRouteChecker";
import { textLinkClass } from "@/components/ui/primitives";
import { db } from "@/db";
import { getAuthContext } from "@/lib/auth/session";
import { HOME_COUNTRY } from "@/lib/domain/route-helpers";
import { getActiveRouteCountries } from "@/lib/domain/routes";
import {
  DEFAULT_LOCALE,
  localizePublicPath,
  type Locale,
} from "@/lib/i18n/config";
import { getMessages } from "@/lib/i18n/messages";

async function RouteCheckerLoader({ locale }: { locale: Locale }) {
  await connection();

  let home = HOME_COUNTRY;
  let partners: Array<{ code: string; name: string }> = [];
  let loadError = false;
  let viewerRole: RouteCheckerViewerRole = "guest";
  let viewerUsername: string | null = null;

  try {
    const [routeData, ctx] = await Promise.all([
      getActiveRouteCountries(db),
      getAuthContext(),
    ]);
    home = routeData.home;
    partners = routeData.partners;

    if (ctx) {
      if (!ctx.profile) {
        viewerRole = "onboarding";
      } else if (ctx.profile.status === "active") {
        viewerRole = ctx.profile.role;
        viewerUsername = ctx.profile.username;
      }
    }
  } catch {
    loadError = true;
  }

  return (
    <PublicRouteChecker
      initialHome={home}
      initialPartners={partners}
      initialLoadError={loadError}
      viewerRole={viewerRole}
      viewerUsername={viewerUsername}
      locale={locale}
    />
  );
}

export function SendAnItemPageView({
  locale = DEFAULT_LOCALE,
}: {
  locale?: Locale;
}) {
  const t = getMessages(locale).sendAnItem;

  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      <PublicSiteHeader locale={locale} />

      <main className="flex-1 py-10 sm:py-14 lg:py-16">
        <div className="mx-auto max-w-[1200px] px-5 sm:px-6 lg:px-8">
          <div className="grid items-start gap-8 lg:grid-cols-12 lg:gap-12">
            <div className="lg:col-span-6">
              <h1 className="text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
                {t.heading}
              </h1>
              <p className="mt-4 max-w-[60ch] text-[17px] leading-[1.65] text-ink-muted sm:text-[18px]">
                {t.body}
              </p>
              <p className="mt-3 max-w-[60ch] text-base font-medium text-ink">
                {t.supportingLine}
              </p>
            </div>

            <div className="lg:col-span-6">
              <Suspense
                fallback={
                  <div
                    id="check-route"
                    className="rounded-xl border border-border bg-surface p-6 sm:p-7"
                  >
                    <h2 className="text-xl font-semibold tracking-tight text-ink">
                      {t.selectorHeading}
                    </h2>
                    <p className="mt-4 text-sm text-ink-muted">
                      {t.loadingCountries}
                    </p>
                  </div>
                }
              >
                <RouteCheckerLoader locale={locale} />
              </Suspense>
            </div>
          </div>

          <div className="mt-12 grid gap-8 border-t border-border pt-10 md:grid-cols-2 md:gap-12">
            <section aria-labelledby="sender-ready-heading">
              <h2
                id="sender-ready-heading"
                className="text-xl font-semibold tracking-tight text-ink"
              >
                {t.whatToHaveReadyHeading}
              </h2>
              <p className="mt-3 max-w-[60ch] text-[17px] leading-[1.6] text-ink-muted">
                {t.whatToHaveReadyBody}
              </p>
            </section>

            <section aria-labelledby="sender-next-heading">
              <h2
                id="sender-next-heading"
                className="text-xl font-semibold tracking-tight text-ink"
              >
                {t.whatHappensNextHeading}
              </h2>
              <p className="mt-3 max-w-[60ch] text-[17px] leading-[1.6] text-ink-muted">
                {t.whatHappensNextBody}
              </p>
            </section>
          </div>

          <div className="mt-12 border-t border-border pt-7 text-base text-ink-muted">
            {t.bottomPrompt}{" "}
            <Link
              href={localizePublicPath("/for-travelers", locale)}
              className={textLinkClass}
            >
              {t.bottomLink}
            </Link>
          </div>
        </div>
      </main>

      <PublicFooter locale={locale} />
    </div>
  );
}
