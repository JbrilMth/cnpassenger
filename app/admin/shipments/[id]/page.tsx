import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { AdminShipmentDetailClient } from "@/components/AdminShipmentDetailClient";
import { AdminShell } from "@/components/AdminShell";
import { db } from "@/db";
import { profiles, requests, shipments, trips } from "@/db/schema";
import { requireActiveProfile } from "@/lib/auth/session";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function AdminShipmentDetailContent({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ returnTo?: string }>;
}) {
  await connection();
  const { id } = await params;
  const sp = await searchParams;

  const { profile } = await requireActiveProfile({
    roles: ["admin"],
    nextPath: `/admin/shipments/${id}`,
  });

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

  const safeReturnTo =
    sp.returnTo && sp.returnTo.startsWith("/admin/shipments")
      ? sp.returnTo
      : "/admin/shipments";

  return (
    <AdminShell profile={profile}>
      <AdminShipmentDetailClient
        initialShipment={shipment}
        initialRequest={reqRow[0]?.request ?? null}
        customer={reqRow[0]?.customer ?? null}
        initialTrip={tripRow[0]?.trip ?? null}
        traveler={tripRow[0]?.traveler ?? null}
        returnTo={safeReturnTo}
      />
    </AdminShell>
  );
}

export default function AdminShipmentDetailPage({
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
          Loading shipment…
        </div>
      }
    >
      <AdminShipmentDetailContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}
