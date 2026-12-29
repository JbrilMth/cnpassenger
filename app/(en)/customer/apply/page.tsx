import Link from "next/link";
import { Suspense } from "react";
import { CustomerApplicationForm } from "@/components/CustomerApplicationForm";
import { WorkspaceHeader } from "@/components/WorkspaceHeader";
import { AlertBanner, buttonClass } from "@/components/ui/primitives";
import { db } from "@/db";
import {
  buildCustomerApplyPath,
  normalizeCountryCodeQuery,
} from "@/lib/auth/redirects";
import { requireActiveProfile } from "@/lib/auth/session";
import { HOME_COUNTRY, isValidRoutePair } from "@/lib/domain/route-helpers";
import { getActiveRouteCountries } from "@/lib/domain/routes";

async function CustomerApplyContent({
  searchParams,
}: {
  searchParams: Promise<{ from?: string; to?: string }>;
}) {
  const params = await searchParams;
  const fromParam = normalizeCountryCodeQuery(params.from);
  const toParam = normalizeCountryCodeQuery(params.to);
  const nextPath = buildCustomerApplyPath(fromParam, toParam);

  const { profile } = await requireActiveProfile({
    roles: ["customer"],
    nextPath,
  });

  let home = HOME_COUNTRY;
  let partners: Array<{ code: string; name: string }> = [];
  let loadError = false;

  try {
    const active = await getActiveRouteCountries(db);
    home = active.home;
    partners = active.partners;
  } catch {
    loadError = true;
  }

  const hasRouteQuery = Boolean(fromParam || toParam);
  const queryRouteValid =
    !loadError &&
    hasRouteQuery &&
    isValidRoutePair(fromParam, toParam, home, partners);

  const initialPickupCountry = queryRouteValid ? fromParam : "";
  const initialDestinationCountry = queryRouteValid ? toParam : "";
  const initialRouteWarning =
    !loadError && hasRouteQuery && !queryRouteValid
      ? "This route is no longer available. Please choose another."
      : null;

  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <WorkspaceHeader profile={profile} activeSection="workspace" />
      <main className="mx-auto w-full max-w-[760px] flex-1 px-5 py-8 sm:px-6">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">
              Delivery request
            </p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight text-ink">
              Send an item
            </h1>
          </div>
          <Link
            href="/customer"
            className="text-sm font-medium text-ink-muted hover:text-ink"
          >
            Back to My requests
          </Link>
        </div>

        {loadError ? (
          <AlertBanner
            tone="error"
            title="We couldn’t load supported countries right now."
            action={
              <Link
                href={nextPath}
                className={buttonClass({ variant: "secondary", size: "sm" })}
              >
                Try again
              </Link>
            }
          >
            Please try again in a moment.
          </AlertBanner>
        ) : (
          <CustomerApplicationForm
            homeCountry={home}
            partnerCountries={partners}
            initialPickupCountry={initialPickupCountry}
            initialDestinationCountry={initialDestinationCountry}
            initialRouteWarning={initialRouteWarning}
          />
        )}
      </main>
    </div>
  );
}

export default function CustomerApplyPage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string; to?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-canvas text-sm text-ink-muted">
          Loading delivery form…
        </div>
      }
    >
      <CustomerApplyContent searchParams={searchParams} />
    </Suspense>
  );
}
