import { and, desc, eq, ilike, or } from "drizzle-orm";
import Link from "next/link";
import { Suspense } from "react";
import {
  AdminPaginationBar,
  paginateList,
} from "@/components/AdminPagination";
import { AdminShell } from "@/components/AdminShell";
import { AdminShipmentsClient } from "@/components/AdminShipmentsClient";
import { AlertBanner, buttonClass, fieldClass } from "@/components/ui/primitives";
import { db } from "@/db";
import { type Shipment, shipments } from "@/db/schema";
import { requireAdminPage } from "@/lib/auth/session";
import { buildAdminHref } from "@/lib/config/admin-href";
import { SHIPMENT_STAGES } from "@/lib/constants/locations";
import { shipmentStageSchema } from "@/lib/validation/schemas";

async function AdminShipmentsContent({
  params,
  searchParams,
}: {
  params: Promise<{ portal: string }>;
  searchParams: Promise<{
    q?: string;
    stage?: string;
    manual?: string;
    page?: string;
  }>;
}) {
  const { portal } = await params;
  const { profile, adminBasePath } = await requireAdminPage(portal);

  const sp = await searchParams;
  const q = sp.q?.trim() || "";
  const stage = sp.stage?.trim() || "";
  const manual = sp.manual === "1";

  const conditions = [];
  if (stage && shipmentStageSchema.safeParse(stage).success) {
    conditions.push(
      eq(shipments.stage, stage as typeof shipments.$inferSelect.stage)
    );
  }
  if (manual) {
    conditions.push(eq(shipments.needsManualResolution, true));
  }
  if (q) {
    const pattern = `%${q}%`;
    conditions.push(
      or(
        ilike(shipments.referenceCode, pattern),
        ilike(shipments.requestRefSnapshot, pattern),
        ilike(shipments.tripRefSnapshot, pattern),
        ilike(shipments.customerNameSnapshot, pattern),
        ilike(shipments.travelerNameSnapshot, pattern),
        ilike(shipments.routeSnapshot, pattern)
      )
    );
  }

  let allRows: Shipment[] = [];
  let loadError = false;
  try {
    allRows = await db
      .select()
      .from(shipments)
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(desc(shipments.assignedAt));
  } catch {
    loadError = true;
  }

  const pagination = paginateList(allRows, sp.page);
  const shipmentsBase = buildAdminHref(adminBasePath, "/shipments");

  const currentQuery = new URLSearchParams();
  if (q) currentQuery.set("q", q);
  if (stage) currentQuery.set("stage", stage);
  if (manual) currentQuery.set("manual", "1");
  if (pagination.page > 1) currentQuery.set("page", String(pagination.page));
  const returnTo = currentQuery.toString()
    ? `${shipmentsBase}?${currentQuery.toString()}`
    : shipmentsBase;

  return (
    <AdminShell
      profile={{
        fullName: profile.fullName,
        username: profile.username,
        email: profile.email,
      }}
      adminBasePath={adminBasePath}
    >
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-ink">
            Shipments
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            Assigned deliveries, agreed RMB rates, internal pickup/delivery
            milestones, and cancellation history.
          </p>
        </div>

        <form
          method="get"
          className="grid grid-cols-1 gap-3 rounded-lg border border-border bg-surface p-4 md:grid-cols-12"
        >
          <input
            type="search"
            name="q"
            defaultValue={q}
            placeholder="Search SHP, RD, EWT, person, or route"
            aria-label="Search shipments"
            className={`md:col-span-5 ${fieldClass({ compact: true })}`}
          />
          <select
            name="stage"
            defaultValue={stage}
            aria-label="Filter by shipment stage"
            className={`md:col-span-3 ${fieldClass({ compact: true })}`}
          >
            <option value="">All stages</option>
            {SHIPMENT_STAGES.map((st) => (
              <option key={st} value={st}>
                {st === "picked_up"
                  ? "Picked Up"
                  : st.charAt(0).toUpperCase() + st.slice(1)}
              </option>
            ))}
          </select>
          <label className="flex items-center gap-2 text-xs font-medium text-ink md:col-span-2">
            <input
              type="checkbox"
              name="manual"
              value="1"
              defaultChecked={manual}
              className="h-4 w-4 accent-[#AC402A]"
            />
            Manual resolution
          </label>
          <div className="flex gap-2 md:col-span-2">
            <button
              type="submit"
              className={`flex-1 ${buttonClass({ variant: "navy", size: "sm" })}`}
            >
              Filter
            </button>
            {q || stage || manual ? (
              <Link
                href={shipmentsBase}
                prefetch={false}
                className={buttonClass({ variant: "secondary", size: "sm" })}
              >
                Reset
              </Link>
            ) : null}
          </div>
        </form>

        {loadError ? (
          <AlertBanner
            tone="error"
            title="We couldn’t load shipments right now."
            action={
              <Link
                href={returnTo}
                prefetch={false}
                className={buttonClass({ variant: "secondary", size: "sm" })}
              >
                Try again
              </Link>
            }
          >
            Database query failed. Please retry.
          </AlertBanner>
        ) : (
          <>
            <AdminShipmentsClient
              key={returnTo}
              initialShipments={pagination.pageItems}
              returnTo={returnTo}
              adminBasePath={adminBasePath}
            />

            <AdminPaginationBar
              basePath={shipmentsBase}
              queryParams={{ q, stage, manual: manual ? "1" : undefined }}
              page={pagination.page}
              totalPages={pagination.totalPages}
              totalItems={pagination.totalItems}
              startIndex={pagination.startIndex}
              endIndex={pagination.endIndex}
            />
          </>
        )}
      </div>
    </AdminShell>
  );
}

export default function AdminShipmentsPage({
  params,
  searchParams,
}: {
  params: Promise<{ portal: string }>;
  searchParams: Promise<{
    q?: string;
    stage?: string;
    manual?: string;
    page?: string;
  }>;
}) {
  return (
    <Suspense fallback={null}>
      <AdminShipmentsContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}
