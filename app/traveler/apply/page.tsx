import Link from "next/link";
import { Suspense } from "react";
import { TravelerApplicationForm } from "@/components/TravelerApplicationForm";
import { WorkspaceHeader } from "@/components/WorkspaceHeader";
import { AlertBanner, buttonClass } from "@/components/ui/primitives";
import { db } from "@/db";
import { requireActiveProfile } from "@/lib/auth/session";
import { HOME_COUNTRY } from "@/lib/domain/route-helpers";
import { getActiveRouteCountries } from "@/lib/domain/routes";

async function TravelerApplyContent() {
  const { profile } = await requireActiveProfile({
    roles: ["traveler"],
    nextPath: "/traveler/apply",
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

  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <WorkspaceHeader profile={profile} activeSection="workspace" />
      <main className="mx-auto w-full max-w-[760px] flex-1 px-5 py-8 sm:px-6">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">
              Traveler trip
            </p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight text-ink">
              Add my trip
            </h1>
          </div>
          <Link
            href="/traveler"
            className="text-sm font-medium text-ink-muted hover:text-ink"
          >
            Back to My trips
          </Link>
        </div>

        {loadError ? (
          <AlertBanner
            tone="error"
            title="We couldn’t load supported countries right now."
            action={
              <Link
                href="/traveler/apply"
                className={buttonClass({ variant: "secondary", size: "sm" })}
              >
                Try again
              </Link>
            }
          >
            Please try again in a moment.
          </AlertBanner>
        ) : (
          <TravelerApplicationForm
            homeCountry={home}
            partnerCountries={partners}
          />
        )}
      </main>
    </div>
  );
}

export default function TravelerApplyPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-canvas text-sm text-ink-muted">
          Loading trip form…
        </div>
      }
    >
      <TravelerApplyContent />
    </Suspense>
  );
}
