import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AdminShipmentDetailClient } from "@/components/AdminShipmentDetailClient";
import { AdminShell } from "@/components/AdminShell";
import { db } from "@/db";
import { profiles, requests, shipments, trips } from "@/db/schema";
import { requireAdminPage } from "@/lib/auth/session";
import { sanitizeAdminReturnTo } from "@/lib/config/admin-href";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function AdminShipmentDetailContent({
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

  const [shipment] = await db
    .select()
    .from(shipments)
    .where(eq(shipments.id, id))
    .limit(1);

  if (!shipment) notFound();

  const [reqRow, tripRow] = await Promise.all([
    shipment.requestId
      ? db
          .select({ request: requests, customer: profiles })
          .from(requests)
          .innerJoin(profiles, eq(requests.customerProfileId, profiles.id))
          .where(eq(requests.id, shipment.requestId))
          .limit(1)
      : Promise.resolve([]),
    shipment.tripId
      ? db
          .select({ trip: trips, traveler: profiles })
          .from(trips)
          .innerJoin(profiles, eq(trips.travelerProfileId, profiles.id))
          .where(eq(trips.id, shipment.tripId))
          .limit(1)
      : Promise.resolve([]),
  ]);

  const safeReturnTo = sanitizeAdminReturnTo(
    sp.returnTo,
    adminBasePath,
    "/shipments"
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
      <AdminShipmentDetailClient
        initialShipment={shipment}
        initialRequest={reqRow[0]?.request ?? null}
        customer={reqRow[0]?.customer ?? null}
        initialTrip={tripRow[0]?.trip ?? null}
        traveler={tripRow[0]?.traveler ?? null}
        returnTo={safeReturnTo}
        adminBasePath={adminBasePath}
      />
    </AdminShell>
  );
}

export default function AdminShipmentDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ portal: string; id: string }>;
  searchParams: Promise<{ returnTo?: string }>;
}) {
  return (
    <Suspense fallback={null}>
      <AdminShipmentDetailContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}
