import { asc, desc, eq } from "drizzle-orm";
import Link from "next/link";
import { Suspense } from "react";
import { AdminCountriesClient } from "@/components/AdminCountriesClient";
import { AdminShell } from "@/components/AdminShell";
import { db } from "@/db";
import { countries, requests, trips } from "@/db/schema";
import { requireActiveProfile } from "@/lib/auth/session";

async function AdminCountriesContent() {
  const { profile } = await requireActiveProfile({
    roles: ["admin"],
    nextPath: "/admin/countries",
  });

  const [countriesList, reviewTrips, reviewRequests] = await Promise.all([
    db
      .select()
      .from(countries)
      .orderBy(desc(countries.isHome), asc(countries.name)),
    db
      .select({ id: trips.id, referenceCode: trips.referenceCode })
      .from(trips)
      .where(eq(trips.routeReviewRequired, true)),
    db
      .select({ id: requests.id, referenceCode: requests.referenceCode })
      .from(requests)
      .where(eq(requests.routeReviewRequired, true)),
  ]);

  return (
    <AdminShell profile={profile}>
      <div className="space-y-6">
        <AdminCountriesClient initialCountries={countriesList} />

        {reviewTrips.length > 0 || reviewRequests.length > 0 ? (
          <section className="rounded-lg border border-[#F59E0B]/40 bg-[#FEF3C7] p-5 text-sm text-[#78350F]">
            <h2 className="font-semibold">
              Historical routes flagged for review
            </h2>
            <p className="mt-1 text-xs">
              These existing records were flagged during migration and are
              excluded from new shipment assignments until reviewed.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {reviewTrips.map((t) => (
                <Link
                  key={t.id}
                  href={`/admin/trips/${t.id}`}
                  className="rounded border border-[#78350F]/30 bg-white px-2.5 py-1 font-mono text-xs font-semibold text-[#142D3B] underline"
                >
                  {t.referenceCode}
                </Link>
              ))}
              {reviewRequests.map((r) => (
                <Link
                  key={r.id}
                  href={`/admin/requests/${r.id}`}
                  className="rounded border border-[#78350F]/30 bg-white px-2.5 py-1 font-mono text-xs font-semibold text-[#142D3B] underline"
                >
                  {r.referenceCode}
                </Link>
              ))}
            </div>
          </section>
        ) : null}
      </div>
    </AdminShell>
  );
}

export default function AdminCountriesPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-canvas-ops text-sm text-[#4B616E]">
          Loading countries…
        </div>
      }
    >
      <AdminCountriesContent />
    </Suspense>
  );
}
