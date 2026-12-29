import { desc, eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AdminShell } from "@/components/AdminShell";
import { AdminTripDetailClient } from "@/components/AdminTripDetailClient";
import { db } from "@/db";
import { profiles, shipments, trips } from "@/db/schema";
import { requireAdminPage } from "@/lib/auth/session";
import { sanitizeAdminReturnTo } from "@/lib/config/admin-href";
import { getActiveRouteCountries } from "@/lib/domain/routes";
import { getDeleteImpact } from "@/lib/domain/shipments";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function AdminTripDetailContent({
  params,
  searchParams,
}: {
  params: Promise<{ portal: string; id: string }>;
  searchParams: Promise<{ returnTo?: string }>;
}) {
  const { portal, id } = await params;
  const sp = await searchParams;
  const { profile, adminBasePath } = await requireAdminPage(portal);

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

  const safeReturnTo = sanitizeAdminReturnTo(
    sp.returnTo,
    adminBasePath,
    "/trips"
  );

  return (
    <AdminShell
      profile={{
        fullName: profile.fullName,
        username: profile.username,
        email: profile.email,
      }}
      adminBasePath={adminBasePath}
    >
      <AdminTripDetailClient
        initialTrip={row.trip}
        traveler={row.traveler}
        initialShipments={linkedShipments}
        initialDeleteImpact={deleteImpact}
        homeCountry={activeCountries.home}
        partnerCountries={activeCountries.partners}
        returnTo={safeReturnTo}
        adminBasePath={adminBasePath}
      />
    </AdminShell>
  );
}

export default function AdminTripDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ portal: string; id: string }>;
  searchParams: Promise<{ returnTo?: string }>;
}) {
  return (
    <Suspense fallback={null}>
      <AdminTripDetailContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}
