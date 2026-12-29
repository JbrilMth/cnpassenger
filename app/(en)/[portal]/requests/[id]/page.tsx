import { desc, eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AdminRequestDetailClient } from "@/components/AdminRequestDetailClient";
import { AdminShell } from "@/components/AdminShell";
import { db } from "@/db";
import { profiles, requests, shipments } from "@/db/schema";
import { requireAdminPage } from "@/lib/auth/session";
import { sanitizeAdminReturnTo } from "@/lib/config/admin-href";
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
  params: Promise<{ portal: string; id: string }>;
  searchParams: Promise<{ returnTo?: string }>;
}) {
  const { portal, id } = await params;
  const sp = await searchParams;
  const { profile, adminBasePath } = await requireAdminPage(portal);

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

  const safeReturnTo = sanitizeAdminReturnTo(
    sp.returnTo,
    adminBasePath,
    "/requests"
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
      <AdminRequestDetailClient
        initialRequest={row.request}
        customer={row.customer}
        initialShipments={linkedShipments}
        initialCompatibleTrips={compatibleTrips}
        initialDeleteImpact={deleteImpact}
        homeCountry={activeCountries.home}
        partnerCountries={activeCountries.partners}
        returnTo={safeReturnTo}
        adminBasePath={adminBasePath}
      />
    </AdminShell>
  );
}

export default function AdminRequestDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ portal: string; id: string }>;
  searchParams: Promise<{ returnTo?: string }>;
}) {
  return (
    <Suspense fallback={null}>
      <AdminRequestDetailContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}
