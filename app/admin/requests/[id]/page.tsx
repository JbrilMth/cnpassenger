import { desc, eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AdminRequestDetailClient } from "@/components/AdminRequestDetailClient";
import { AdminShell } from "@/components/AdminShell";
import { db } from "@/db";
import { profiles, requests, shipments } from "@/db/schema";
import { requireActiveProfile } from "@/lib/auth/session";
import { getActiveRouteCountries } from "@/lib/domain/routes";
import {
  getDeleteImpact,
  listCompatibleTripsForRequest,
} from "@/lib/domain/shipments";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function AdminRequestDetailContent({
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
    nextPath: `/admin/requests/${id}`,
  });

  if (!UUID_REGEX.test(id)) notFound();

  const [row] = await db
    .select({ request: requests, customer: profiles })
    .from(requests)
    .innerJoin(profiles, eq(requests.customerProfileId, profiles.id))
    .where(eq(requests.id, id))
    .limit(1);

  if (!row) notFound();

  const [linkedShipments, compatibleTrips, deleteImpact, activeCountries] =
    await Promise.all([
      db
        .select()
        .from(shipments)
        .where(eq(shipments.requestId, id))
        .orderBy(desc(shipments.assignedAt)),
      listCompatibleTripsForRequest(db, row.request),
      getDeleteImpact(db, "request", id),
      getActiveRouteCountries(db),
    ]);

  const safeReturnTo =
    sp.returnTo && sp.returnTo.startsWith("/admin")
      ? sp.returnTo
      : "/admin/requests";

  return (
    <AdminShell profile={profile}>
      <AdminRequestDetailClient
        initialRequest={row.request}
        customer={row.customer}
        initialShipments={linkedShipments}
        initialCompatibleTrips={compatibleTrips}
        initialDeleteImpact={deleteImpact}
        homeCountry={activeCountries.home}
        partnerCountries={activeCountries.partners}
        returnTo={safeReturnTo}
      />
    </AdminShell>
  );
}

export default function AdminRequestDetailPage({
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
          Loading request workspace…
        </div>
      }
    >
      <AdminRequestDetailContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}
