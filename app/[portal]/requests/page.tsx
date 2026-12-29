import { and, desc, eq, ilike, inArray, or } from "drizzle-orm";
import Link from "next/link";
import { Suspense } from "react";
import { AdminFilterBar, ScrollSaveLink } from "@/components/AdminFilterBar";
import {
  AdminPaginationBar,
  paginateList,
} from "@/components/AdminPagination";
import { AdminShell } from "@/components/AdminShell";
import { ShipmentStageBadge, StatusBadge } from "@/components/StatusBadge";
import { AlertBanner, buttonClass } from "@/components/ui/primitives";
import { db } from "@/db";
import {
  type DeliveryRequest,
  type Profile,
  profiles,
  requests,
  type Shipment,
  shipments,
} from "@/db/schema";
import { requireAdminPage } from "@/lib/auth/session";
import { buildAdminHref } from "@/lib/config/admin-href";
import { getRequestNextAction } from "@/lib/domain/admin-queue";
import { formatDecimalDisplay } from "@/lib/domain/format";
import { applicationStatusSchema } from "@/lib/validation/schemas";

async function AdminRequestsContent({
  params,
  searchParams,
}: {
  params: Promise<{ portal: string }>;
  searchParams: Promise<{
    q?: string;
    route?: string;
    status?: string;
    page?: string;
  }>;
}) {
  const { portal } = await params;
  const { profile, adminBasePath } = await requireAdminPage(portal);

  const sp = await searchParams;
  const q = sp.q?.trim() || "";
  const route = sp.route?.trim() || "";
  const status = sp.status?.trim() || "";

  const conditions = [];
  if (status && applicationStatusSchema.safeParse(status).success) {
    conditions.push(
      eq(requests.status, status as typeof requests.$inferSelect.status)
    );
  }
  if (q) {
    const pattern = `%${q}%`;
    conditions.push(
      or(
        ilike(requests.referenceCode, pattern),
        ilike(profiles.username, pattern),
        ilike(profiles.fullName, pattern),
        ilike(profiles.phoneE164, pattern),
        ilike(profiles.whatsappE164, pattern),
        ilike(profiles.wechatId, pattern)
      )
    );
  }
  if (route) {
    const pattern = `%${route}%`;
    conditions.push(
      or(
        ilike(requests.pickupCity, pattern),
        ilike(requests.pickupCountry, pattern),
        ilike(requests.destinationCity, pattern),
        ilike(requests.destinationCountry, pattern)
      )
    );
  }

  let allRows: Array<{ request: DeliveryRequest; customer: Profile }> = [];
  let activeShipments: Shipment[] = [];
  let loadError = false;

  try {
    allRows = await db
      .select({ request: requests, customer: profiles })
      .from(requests)
      .innerJoin(profiles, eq(requests.customerProfileId, profiles.id))
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(desc(requests.createdAt));

    const tempPagination = paginateList(allRows, sp.page);
    const reqIds = tempPagination.pageItems.map((r) => r.request.id);
    activeShipments =
      reqIds.length > 0
        ? await db
            .select()
            .from(shipments)
            .where(
              and(
                inArray(shipments.requestId, reqIds),
                inArray(shipments.stage, ["assigned", "picked_up", "delivered"])
              )
            )
        : [];
  } catch {
    loadError = true;
  }

  const pagination = paginateList(allRows, sp.page);
  const rows = pagination.pageItems;
  const activeMap = new Map(activeShipments.map((s) => [s.requestId, s]));
  const requestsBase = buildAdminHref(adminBasePath, "/requests");

  const currentQuery = new URLSearchParams();
  if (q) currentQuery.set("q", q);
  if (route) currentQuery.set("route", route);
  if (status) currentQuery.set("status", status);
  if (pagination.page > 1) currentQuery.set("page", String(pagination.page));
  const returnTo = currentQuery.toString()
    ? `${requestsBase}?${currentQuery.toString()}`
    : requestsBase;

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
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-ink">
              Delivery requests
            </h1>
            <p className="mt-1 text-sm text-ink-muted">
              Review customer applications, match eligible requests to trips, or
              open assigned shipments.
            </p>
          </div>
          <Link
            href={buildAdminHref(adminBasePath, "/requests/new")}
            prefetch={false}
            className={buttonClass({ variant: "primary", size: "md" })}
          >
            New request on behalf
          </Link>
        </div>

        <AdminFilterBar storageKey="admin-requests" />

        {loadError ? (
          <AlertBanner
            tone="error"
            title="We couldn’t load delivery requests right now."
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
        ) : rows.length === 0 ? (
          <div className="rounded-lg border border-border bg-surface p-8 text-center text-sm text-ink-muted">
            No delivery requests match the current filters.
          </div>
        ) : (
          <>
            <div className="hidden overflow-x-auto rounded-lg border border-border bg-surface md:block">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-border bg-surface-subtle text-xs font-semibold uppercase tracking-wider text-ink-muted">
                    <th className="px-4 py-3">Reference</th>
                    <th className="px-4 py-3">Customer</th>
                    <th className="px-4 py-3">Pickup → Destination</th>
                    <th className="px-4 py-3 text-right">Weight</th>
                    <th className="px-4 py-3">Shipment</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Next action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {rows.map(({ request, customer }) => {
                    const active = activeMap.get(request.id) ?? null;
                    const detailHref = `${buildAdminHref(adminBasePath, `/requests/${request.id}`)}?returnTo=${encodeURIComponent(returnTo)}`;
                    const nextAction = getRequestNextAction({
                      requestId: request.id,
                      requestStatus: request.status,
                      activeShipment: active,
                      adminBasePath,
                      returnTo,
                    });

                    return (
                      <tr
                        key={request.id}
                        className="transition-colors duration-150 hover:bg-surface-subtle"
                      >
                        <td className="px-4 py-3.5 font-mono font-semibold tabular-nums">
                          <ScrollSaveLink
                            href={detailHref}
                            storageKey="admin-requests"
                            className="text-accent underline"
                          >
                            {request.referenceCode}
                          </ScrollSaveLink>
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="font-medium text-ink">
                            {customer.fullName}
                          </div>
                          <div className="text-xs text-ink-muted">
                            @{customer.username}
                          </div>
                        </td>
                        <td className="px-4 py-3.5 text-ink">
                          {request.pickupCity}, {request.pickupCountry} →{" "}
                          {request.destinationCity},{" "}
                          {request.destinationCountry}
                        </td>
                        <td className="tabular-nums px-4 py-3.5 text-right font-medium text-ink">
                          {formatDecimalDisplay(request.requestedWeightKg)} kg
                        </td>
                        <td className="px-4 py-3.5">
                          {active ? (
                            <div className="flex items-center gap-1.5">
                              <ShipmentStageBadge stage={active.stage} />
                              <Link
                                href={buildAdminHref(
                                  adminBasePath,
                                  `/shipments/${active.id}`
                                )}
                                prefetch={false}
                                className="tabular-nums font-mono text-xs font-medium text-ink underline"
                              >
                                {active.referenceCode}
                              </Link>
                            </div>
                          ) : (
                            <span className="text-xs text-ink-subtle">
                              Unassigned
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3.5">
                          <StatusBadge status={request.status} />
                        </td>
                        <td className="px-4 py-3.5 text-right">
                          <Link
                            href={
                              nextAction.kind === "open_shipment"
                                ? `${nextAction.href}?returnTo=${encodeURIComponent(returnTo)}`
                                : nextAction.href
                            }
                            prefetch={false}
                            className={
                              nextAction.kind === "open_match"
                                ? buttonClass({ variant: "primary", size: "sm" })
                                : "inline-flex min-h-[36px] items-center justify-center rounded-md border border-navy bg-surface px-3 py-1.5 text-xs font-semibold text-ink transition-colors duration-150 hover:bg-navy hover:text-white"
                            }
                          >
                            {nextAction.label}
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="space-y-3 md:hidden">
              {rows.map(({ request, customer }) => {
                const active = activeMap.get(request.id) ?? null;
                const detailHref = `${buildAdminHref(adminBasePath, `/requests/${request.id}`)}?returnTo=${encodeURIComponent(returnTo)}`;
                const nextAction = getRequestNextAction({
                  requestId: request.id,
                  requestStatus: request.status,
                  activeShipment: active,
                  adminBasePath,
                  returnTo,
                });

                return (
                  <div
                    key={request.id}
                    className="space-y-2.5 rounded-lg border border-border bg-surface p-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <ScrollSaveLink
                        href={detailHref}
                        storageKey="admin-requests"
                        className="tabular-nums font-mono text-sm font-semibold text-accent underline"
                      >
                        {request.referenceCode}
                      </ScrollSaveLink>
                      <StatusBadge status={request.status} />
                    </div>
                    <p className="text-sm font-medium text-ink">
                      {request.pickupCity}, {request.pickupCountry} →{" "}
                      {request.destinationCity}, {request.destinationCountry}
                    </p>
                    <div className="flex flex-wrap items-center gap-3 text-xs text-ink-muted tabular-nums">
                      <span>{customer.fullName}</span>
                      <span>
                        {formatDecimalDisplay(request.requestedWeightKg)} kg
                      </span>
                      {active ? (
                        <ShipmentStageBadge stage={active.stage} />
                      ) : null}
                    </div>
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <Link
                        href={
                          nextAction.kind === "open_shipment"
                            ? `${nextAction.href}?returnTo=${encodeURIComponent(returnTo)}`
                            : nextAction.href
                        }
                        prefetch={false}
                        className={
                          nextAction.kind === "open_match"
                            ? buttonClass({ variant: "primary", size: "sm" })
                            : "inline-flex min-h-[36px] items-center rounded-md border border-navy bg-surface px-3 py-1.5 text-xs font-semibold text-ink"
                        }
                      >
                        {nextAction.label}
                      </Link>
                      {active ? (
                        <ScrollSaveLink
                          href={detailHref}
                          storageKey="admin-requests"
                          className={buttonClass({
                            variant: "secondary",
                            size: "sm",
                          })}
                        >
                          Request details
                        </ScrollSaveLink>
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </div>

            <AdminPaginationBar
              basePath={requestsBase}
              queryParams={{ q, route, status }}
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

export default function AdminRequestsPage({
  params,
  searchParams,
}: {
  params: Promise<{ portal: string }>;
  searchParams: Promise<{
    q?: string;
    route?: string;
    status?: string;
    page?: string;
  }>;
}) {
  return (
    <Suspense fallback={null}>
      <AdminRequestsContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}
