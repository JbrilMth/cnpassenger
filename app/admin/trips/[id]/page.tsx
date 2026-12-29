import { desc, eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AdminShell } from "@/components/AdminShell";
import { AdminTripDetailClient } from "@/components/AdminTripDetailClient";
import { db } from "@/db";
import { profiles, shipments, trips } from "@/db/schema";
import { requireActiveProfile } from "@/lib/auth/session";
import { getActiveRouteCountries } from "@/lib/domain/routes";
import { getDeleteImpact } from "@/lib/domain/shipments";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function AdminTripDetailContent({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ returnTo?: string }>;
}) {
  const { id } = await params;
  const sp = await searchParams;
  const { profile } = await requireActiveProfile({
    roles: ["admin"],
    nextPath: `/admin/trips/${id}`,
  });

  if (!UUID_REGEX.test(id)) notFound();

  const [row] = await db
    .select({ trip: trips, traveler: profiles })
    .from(trips)
    .innerJoin(profiles, eq(trips.travelerProfileId, profiles.id))
    .where(eq(trips.id, id))
    .limit(1);

  if (!row) notFound();

  const [linkedShipments, deleteImpact, activeCountries] = await Promise.all([
    db
      .select()
      .from(shipments)
      .where(eq(shipments.tripId, id))
      .orderBy(desc(shipments.assignedAt)),
    getDeleteImpact(db, "trip", id),
    getActiveRouteCountries(db),
  ]);

  const safeReturnTo =
    sp.returnTo && sp.returnTo.startsWith("/admin")
      ? sp.returnTo
      : "/admin/trips";

  return (
    <AdminShell profile={profile}>
      <AdminTripDetailClient
        initialTrip={row.trip}
        traveler={row.traveler}
        initialShipments={linkedShipments}
        initialDeleteImpact={deleteImpact}
        homeCountry={activeCountries.home}
        partnerCountries={activeCountries.partners}
        returnTo={safeReturnTo}
      />
    </AdminShell>
  );
}

export default function AdminTripDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ returnTo?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-canvas-ops text-sm text-[#4B616E]">
          Loading trip workspace…
        </div>
      }
    >
      <AdminTripDetailContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}
