import { and, desc, eq, ilike, or } from "drizzle-orm";
import Link from "next/link";
import { Suspense } from "react";
import { AdminFilterBar, ScrollSaveLink } from "@/components/AdminFilterBar";
import {
  AdminPaginationBar,
  paginateList,
} from "@/components/AdminPagination";
import { AdminShell } from "@/components/AdminShell";
import { StatusBadge } from "@/components/StatusBadge";
import { AlertBanner, buttonClass } from "@/components/ui/primitives";
import { db } from "@/db";
import { type Profile, profiles, type Trip, trips } from "@/db/schema";
import { requireAdminPage } from "@/lib/auth/session";
import { buildAdminHref } from "@/lib/config/admin-href";
import { formatDecimalDisplay, formatRmb } from "@/lib/domain/format";
import { applicationStatusSchema } from "@/lib/validation/schemas";

async function AdminTripsContent({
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
      eq(trips.status, status as typeof trips.$inferSelect.status)
    );
  }
  if (q) {
    const pattern = `%${q}%`;
    conditions.push(
      or(
        ilike(trips.referenceCode, pattern),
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
        ilike(trips.departureCity, pattern),
        ilike(trips.departureCountry, pattern),
        ilike(trips.arrivalCity, pattern),
        ilike(trips.arrivalCountry, pattern)
      )
    );
  }

  let allRows: Array<{ trip: Trip; traveler: Profile }> = [];
  let loadError = false;

  try {
    allRows = await db
      .select({ trip: trips, traveler: profiles })
      .from(trips)
      .innerJoin(profiles, eq(trips.travelerProfileId, profiles.id))
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(desc(trips.createdAt));
  } catch {
    loadError = true;
  }

  const pagination = paginateList(allRows, sp.page);
  const rows = pagination.pageItems;
  const tripsBase = buildAdminHref(adminBasePath, "/trips");

  const currentQuery = new URLSearchParams();
  if (q) currentQuery.set("q", q);
  if (route) currentQuery.set("route", route);
  if (status) currentQuery.set("status", status);
  if (pagination.page > 1) currentQuery.set("page", String(pagination.page));
  const returnTo = currentQuery.toString()
    ? `${tripsBase}?${currentQuery.toString()}`
    : tripsBase;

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
              Traveler trips
            </h1>
            <p className="mt-1 text-sm text-ink-muted">
              Traveler capacity offers, receiving cutoffs, rates, and linked
              shipments.
            </p>
          </div>
          <Link
            href={buildAdminHref(adminBasePath, "/trips/new")}
            prefetch={false}
            className={buttonClass({ variant: "primary", size: "md" })}
          >
            New trip on behalf
          </Link>
        </div>

        <AdminFilterBar storageKey="admin-trips" />

        {loadError ? (
          <AlertBanner
            tone="error"
            title="We couldn’t load traveler trips right now."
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
            No traveler trips match the current filters.
          </div>
        ) : (
          <>
            <div className="hidden overflow-x-auto rounded-lg border border-border bg-surface md:block">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-border bg-surface-subtle text-xs font-semibold uppercase tracking-wider text-ink-muted">
                    <th className="px-4 py-3">Reference</th>
                    <th className="px-4 py-3">Traveler</th>
                    <th className="px-4 py-3">Departure → Arrival</th>
                    <th className="px-4 py-3">Dates / Cutoff</th>
                    <th className="px-4 py-3 text-right">Capacity</th>
                    <th className="px-4 py-3 text-right">Rate</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Next action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {rows.map(({ trip, traveler }) => {
                    const detailHref = `${buildAdminHref(adminBasePath, `/trips/${trip.id}`)}?returnTo=${encodeURIComponent(returnTo)}`;
                    const needsReview = trip.status === "Submitted";
                    return (
                      <tr
                        key={trip.id}
                        className="transition-colors duration-150 hover:bg-surface-subtle"
                      >
                        <td className="px-4 py-3.5 font-mono font-semibold tabular-nums">
                          <ScrollSaveLink
                            href={detailHref}
                            storageKey="admin-trips"
                            className="text-accent underline"
                          >
                            {trip.referenceCode}
                          </ScrollSaveLink>
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="font-medium text-ink">
                            {traveler.fullName}
                          </div>
                          <div className="text-xs text-ink-muted">
                            @{traveler.username}
                          </div>
                        </td>
                        <td className="px-4 py-3.5 text-ink">
                          {trip.departureCity}, {trip.departureCountry} →{" "}
                          {trip.arrivalCity}, {trip.arrivalCountry}
                        </td>
                        <td className="tabular-nums px-4 py-3.5 text-xs text-ink-muted">
                          <div>
                            {trip.departureDate} → {trip.arrivalDate}
                          </div>
                          <div>Cutoff: {trip.receivingCutoffDate}</div>
                        </td>
                        <td className="tabular-nums px-4 py-3.5 text-right font-medium text-ink">
                          {formatDecimalDisplay(trip.remainingCapacityKg)} of{" "}
                          {formatDecimalDisplay(trip.totalCapacityKg)} kg
                        </td>
                        <td className="tabular-nums px-4 py-3.5 text-right text-ink">
                          {formatRmb(trip.pricePerKgRmb)}/kg
                        </td>
                        <td className="px-4 py-3.5">
                          <StatusBadge status={trip.status} />
                        </td>
                        <td className="px-4 py-3.5 text-right">
                          <ScrollSaveLink
                            href={detailHref}
                            storageKey="admin-trips"
                            className={
                              needsReview
                                ? buttonClass({ variant: "primary", size: "sm" })
                                : "inline-flex min-h-[36px] items-center justify-center rounded-md border border-navy bg-surface px-3 py-1.5 text-xs font-semibold text-ink transition-colors duration-150 hover:bg-navy hover:text-white"
                            }
                          >
                            {needsReview ? "Review trip" : "Open trip"}
                          </ScrollSaveLink>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="space-y-3 md:hidden">
              {rows.map(({ trip, traveler }) => {
                const detailHref = `${buildAdminHref(adminBasePath, `/trips/${trip.id}`)}?returnTo=${encodeURIComponent(returnTo)}`;
                const needsReview = trip.status === "Submitted";
                return (
                  <div
                    key={trip.id}
                    className="space-y-2 rounded-lg border border-border bg-surface p-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <ScrollSaveLink
                        href={detailHref}
                        storageKey="admin-trips"
                        className="tabular-nums font-mono text-sm font-semibold text-accent underline"
                      >
                        {trip.referenceCode}
                      </ScrollSaveLink>
                      <StatusBadge status={trip.status} />
                    </div>
                    <p className="text-sm font-medium text-ink">
                      {trip.departureCity}, {trip.departureCountry} →{" "}
                      {trip.arrivalCity}, {trip.arrivalCountry}
                    </p>
                    <div className="flex flex-wrap gap-3 text-xs text-ink-muted tabular-nums">
                      <span>{traveler.fullName}</span>
                      <span>
                        {formatDecimalDisplay(trip.remainingCapacityKg)} of{" "}
                        {formatDecimalDisplay(trip.totalCapacityKg)} kg
                      </span>
                      <span>{formatRmb(trip.pricePerKgRmb)}/kg</span>
                    </div>
                    <div className="pt-1">
                      <ScrollSaveLink
                        href={detailHref}
                        storageKey="admin-trips"
                        className={
                          needsReview
                            ? buttonClass({ variant: "primary", size: "sm" })
                            : "inline-flex min-h-[36px] items-center rounded-md border border-navy bg-surface px-3 py-1.5 text-xs font-semibold text-ink"
                        }
                      >
                        {needsReview ? "Review trip" : "Open trip"}
                      </ScrollSaveLink>
                    </div>
                  </div>
                );
              })}
            </div>

            <AdminPaginationBar
              basePath={tripsBase}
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

export default function AdminTripsPage({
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
      <AdminTripsContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}
