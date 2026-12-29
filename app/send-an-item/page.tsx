import type { Metadata } from "next";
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
import { createPublicPageMetadata } from "@/lib/config/site";
import { HOME_COUNTRY } from "@/lib/domain/route-helpers";
import { getActiveRouteCountries } from "@/lib/domain/routes";

export const metadata: Metadata = createPublicPageMetadata({
  title: "Send an Item to or from China | CNPassengers",
  description:
    "Check your route and request a delivery to or from China. If we find a suitable traveler, we’ll contact you with the price and handover details.",
  pathname: "/send-an-item",
});

async function RouteCheckerLoader() {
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
    />
  );
}

export default function SendAnItemPage() {
  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      <PublicSiteHeader />

      <main className="flex-1 py-10 sm:py-14 lg:py-16">
        <div className="mx-auto max-w-[1200px] px-5 sm:px-6 lg:px-8">
          <div className="grid items-start gap-8 lg:grid-cols-12 lg:gap-12">
            <div className="lg:col-span-6">
              <h1 className="text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
                What would you like to send?
              </h1>
              <p className="mt-4 max-w-[60ch] text-[17px] leading-[1.65] text-ink-muted sm:text-[18px]">
                A jacket you left behind. A gift for someone back home. Tell us
                where it needs to go and we’ll look for a traveler heading that
                way.
              </p>
              <p className="mt-3 max-w-[60ch] text-base font-medium text-ink">
                If we find a match, you’ll know the price before you decide.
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
                      Where’s it going?
                    </h2>
                    <p className="mt-4 text-sm text-ink-muted">
                      Loading available countries…
                    </p>
                  </div>
                }
              >
                <RouteCheckerLoader />
              </Suspense>
            </div>
          </div>

          <div className="mt-12 grid gap-8 border-t border-border pt-10 md:grid-cols-2 md:gap-12">
            <section aria-labelledby="sender-ready-heading">
              <h2
                id="sender-ready-heading"
                className="text-xl font-semibold tracking-tight text-ink"
              >
                What to have ready
              </h2>
              <p className="mt-3 max-w-[60ch] text-[17px] leading-[1.6] text-ink-muted">
                The pickup and delivery addresses, a short description of the
                item, and its weight in kilos.
              </p>
            </section>

            <section aria-labelledby="sender-next-heading">
              <h2
                id="sender-next-heading"
                className="text-xl font-semibold tracking-tight text-ink"
              >
                What happens next?
              </h2>
              <p className="mt-3 max-w-[60ch] text-[17px] leading-[1.6] text-ink-muted">
                If we find a suitable traveler, we’ll contact you privately to
                discuss the price and handover. You decide whether to go ahead.
              </p>
            </section>
          </div>

          <div className="mt-12 border-t border-border pt-7 text-base text-ink-muted">
            Flying yourself?{" "}
            <Link href="/for-travelers" className={textLinkClass}>
              Offer suitcase space.
            </Link>
          </div>
        </div>
      </main>

      <PublicFooter />
    </div>
  );
}
