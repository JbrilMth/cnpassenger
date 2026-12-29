import { desc, eq } from "drizzle-orm";
import Link from "next/link";
import { Suspense } from "react";
import { StatusBadge } from "@/components/StatusBadge";
import { WorkspaceHeader } from "@/components/WorkspaceHeader";
import {
  AlertBanner,
  buttonClass,
  EmptyState,
} from "@/components/ui/primitives";
import { db } from "@/db";
import { trips } from "@/db/schema";
import { requireActiveProfile } from "@/lib/auth/session";
import { formatDecimalDisplay, formatRmb } from "@/lib/domain/format";

async function TravelerTripsContent() {
  const { profile } = await requireActiveProfile({
    roles: ["traveler"],
    nextPath: "/traveler",
  });

  let rows: Array<{
    id: string;
    referenceCode: string;
    departureCountry: string;
    departureCity: string;
    arrivalCountry: string;
    arrivalCity: string;
    departureDate: string;
    arrivalDate: string;
    totalCapacityKg: string;
    remainingCapacityKg: string;
    pricePerKgRmb: string;
    status: (typeof trips.$inferSelect)["status"];
  }> = [];
  let loadError = false;

  try {
    rows = await db
      .select({
        id: trips.id,
        referenceCode: trips.referenceCode,
        departureCountry: trips.departureCountry,
        departureCity: trips.departureCity,
        arrivalCountry: trips.arrivalCountry,
        arrivalCity: trips.arrivalCity,
        departureDate: trips.departureDate,
        arrivalDate: trips.arrivalDate,
        totalCapacityKg: trips.totalCapacityKg,
        remainingCapacityKg: trips.remainingCapacityKg,
        pricePerKgRmb: trips.pricePerKgRmb,
        status: trips.status,
      })
      .from(trips)
      .where(eq(trips.travelerProfileId, profile.id))
      .orderBy(desc(trips.createdAt));
  } catch {
    loadError = true;
  }

  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <WorkspaceHeader profile={profile} activeSection="workspace" />

      <main className="mx-auto w-full max-w-[1200px] flex-1 px-5 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-ink">
              My trips
            </h1>
            <p className="mt-1 text-sm text-ink-muted">
              Your private flight offers, remaining kilos, per-kilo rate, and
              status.
            </p>
          </div>
          <Link
            href="/traveler/apply"
            className={buttonClass({ variant: "primary", size: "md" })}
          >
            Add my trip
          </Link>
        </div>

        {loadError ? (
          <div className="mt-6">
            <AlertBanner
              tone="error"
              title="We couldn’t load your trips right now."
              action={
                <Link
                  href="/traveler"
                  className={buttonClass({ variant: "secondary", size: "sm" })}
                >
                  Refresh
                </Link>
              }
            >
              Please refresh the page to try again.
            </AlertBanner>
          </div>
        ) : rows.length === 0 ? (
          <div className="mt-8">
            <EmptyState
              title="No trips added yet"
              description="Share an upcoming flight to or from China with your spare kilos and price per kilo in RMB. We’ll tell you what the item is before you decide."
              action={
                <Link
                  href="/traveler/apply"
                  className={buttonClass({ variant: "primary", size: "md" })}
                >
                  Add my trip
                </Link>
              }
            />
          </div>
        ) : (
          <>
            {/* Desktop table */}
            <div className="mt-6 hidden overflow-x-auto rounded-xl border border-border bg-surface md:block">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-border bg-surface-subtle text-xs font-semibold uppercase tracking-wider text-ink-muted">
                    <th className="px-4 py-3">Reference</th>
                    <th className="px-4 py-3">Route</th>
                    <th className="px-4 py-3">Flight dates</th>
                    <th className="px-4 py-3 text-right">Available kg</th>
                    <th className="px-4 py-3 text-right">Remaining kg</th>
                    <th className="px-4 py-3 text-right">Rate (RMB/kg)</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {rows.map((trip) => (
                    <tr
                      key={trip.id}
                      className="transition-colors duration-150 hover:bg-surface-subtle"
                    >
                      <td className="px-4 py-3.5 font-mono text-sm font-semibold tabular-nums">
                        <Link
                          href={`/traveler/trips/${trip.id}`}
                          className="text-accent underline decoration-accent/40 underline-offset-2 hover:text-accent-hover"
                        >
                          {trip.referenceCode}
                        </Link>
                      </td>
                      <td className="px-4 py-3.5 text-ink">
                        {trip.departureCity}, {trip.departureCountry} →{" "}
                        {trip.arrivalCity}, {trip.arrivalCountry}
                      </td>
                      <td className="tabular-nums px-4 py-3.5 text-ink-muted">
                        {trip.departureDate} → {trip.arrivalDate}
                      </td>
                      <td className="tabular-nums px-4 py-3.5 text-right font-medium text-ink">
                        {formatDecimalDisplay(trip.totalCapacityKg)} kg
                      </td>
                      <td className="tabular-nums px-4 py-3.5 text-right font-semibold text-ink">
                        {formatDecimalDisplay(trip.remainingCapacityKg)} kg
                      </td>
                      <td className="tabular-nums px-4 py-3.5 text-right font-medium text-ink">
                        {formatRmb(trip.pricePerKgRmb)}/kg
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge status={trip.status} />
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <Link
                          href={`/traveler/trips/${trip.id}`}
                          className="text-xs font-semibold text-ink underline decoration-border-strong underline-offset-4 hover:text-accent"
                        >
                          View details
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile labeled cards */}
            <div className="mt-6 space-y-3 md:hidden">
              {rows.map((trip) => (
                <Link
                  key={trip.id}
                  href={`/traveler/trips/${trip.id}`}
                  className="block rounded-xl border border-border bg-surface p-4 transition-colors duration-150 hover:border-navy/40"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="tabular-nums font-mono text-sm font-semibold text-accent">
                      {trip.referenceCode}
                    </span>
                    <StatusBadge status={trip.status} />
                  </div>
                  <p className="mt-2.5 text-sm font-semibold text-ink">
                    {trip.departureCity}, {trip.departureCountry} →{" "}
                    {trip.arrivalCity}, {trip.arrivalCountry}
                  </p>
                  <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 border-t border-border pt-3 text-xs">
                    <div>
                      <dt className="text-ink-muted">Flight dates</dt>
                      <dd className="tabular-nums mt-0.5 font-medium text-ink">
                        {trip.departureDate} → {trip.arrivalDate}
                      </dd>
                    </div>
                    <div className="text-right">
                      <dt className="text-ink-muted">Rate</dt>
                      <dd className="tabular-nums mt-0.5 font-semibold text-ink">
                        {formatRmb(trip.pricePerKgRmb)}/kg
                      </dd>
                    </div>
                    <div>
                      <dt className="text-ink-muted">Available capacity</dt>
                      <dd className="tabular-nums mt-0.5 font-medium text-ink">
                        {formatDecimalDisplay(trip.totalCapacityKg)} kg
                      </dd>
                    </div>
                    <div className="text-right">
                      <dt className="text-ink-muted">Remaining capacity</dt>
                      <dd className="tabular-nums mt-0.5 font-semibold text-ink">
                        {formatDecimalDisplay(trip.remainingCapacityKg)} kg
                      </dd>
                    </div>
                  </dl>
                </Link>
              ))}
            </div>
          </>
        )}
      </main>
    </div>
  );
}

export default function TravelerDashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-canvas text-sm text-ink-muted">
          Loading trips…
        </div>
      }
    >
      <TravelerTripsContent />
    </Suspense>
  );
}
