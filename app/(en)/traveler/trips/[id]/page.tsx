import { and, eq } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { StatusBadge } from "@/components/StatusBadge";
import { WorkspaceHeader } from "@/components/WorkspaceHeader";
import { db } from "@/db";
import { trips } from "@/db/schema";
import { requireActiveProfile } from "@/lib/auth/session";
import { formatDecimalDisplay, formatRmb } from "@/lib/domain/format";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function TravelerTripDetailContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { profile } = await requireActiveProfile({
    roles: ["traveler"],
    nextPath: `/traveler/trips/${id}`,
  });

  if (!UUID_REGEX.test(id)) {
    notFound();
  }

  const [trip] = await db
    .select({
      id: trips.id,
      referenceCode: trips.referenceCode,
      departureCountry: trips.departureCountry,
      departureCity: trips.departureCity,
      receivingAddress: trips.receivingAddress,
      departureDate: trips.departureDate,
      departureFlightNumber: trips.departureFlightNumber,
      receivingCutoffDate: trips.receivingCutoffDate,
      arrivalCountry: trips.arrivalCountry,
      arrivalCity: trips.arrivalCity,
      arrivalDate: trips.arrivalDate,
      arrivalFlightNumber: trips.arrivalFlightNumber,
      totalCapacityKg: trips.totalCapacityKg,
      remainingCapacityKg: trips.remainingCapacityKg,
      pricePerKgRmb: trips.pricePerKgRmb,
      requirements: trips.requirements,
      status: trips.status,
      createdAt: trips.createdAt,
    })
    .from(trips)
    .where(and(eq(trips.id, id), eq(trips.travelerProfileId, profile.id)))
    .limit(1);

  if (!trip) {
    notFound();
  }

  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <WorkspaceHeader profile={profile} activeSection="workspace" />
      <main className="mx-auto w-full max-w-[760px] flex-1 px-5 py-8 sm:px-6">
        <div className="mb-4">
          <Link
            href="/traveler"
            className="text-sm font-medium text-ink-muted hover:text-ink"
          >
            ← Back to My trips
          </Link>
        </div>

        <div className="rounded-xl border border-border bg-surface p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-5">
            <div>
              <span className="tabular-nums font-mono text-lg font-semibold text-accent">
                {trip.referenceCode}
              </span>
              <h1 className="mt-1 text-xl font-semibold text-ink">
                {trip.departureCity}, {trip.departureCountry} →{" "}
                {trip.arrivalCity}, {trip.arrivalCountry}
              </h1>
            </div>
            <StatusBadge status={trip.status} />
          </div>

          <dl className="mt-6 grid grid-cols-1 gap-4 rounded-lg border border-border bg-surface-subtle p-4 sm:grid-cols-3">
            <div>
              <dt className="text-xs font-medium text-ink-muted">
                Available capacity
              </dt>
              <dd className="tabular-nums mt-0.5 text-lg font-semibold text-ink">
                {formatDecimalDisplay(trip.totalCapacityKg)} kg
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-ink-muted">
                Remaining capacity
              </dt>
              <dd className="tabular-nums mt-0.5 text-lg font-semibold text-ink">
                {formatDecimalDisplay(trip.remainingCapacityKg)} kg
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-ink-muted">
                Price per kilo
              </dt>
              <dd className="tabular-nums mt-0.5 text-lg font-semibold text-ink">
                {formatRmb(trip.pricePerKgRmb)}/kg
              </dd>
            </div>
          </dl>

          <dl className="mt-6 grid grid-cols-1 gap-5 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wider text-ink-subtle">
                Departure flight
              </dt>
              <dd className="tabular-nums mt-1 font-medium text-ink">
                {trip.departureDate} · {trip.departureFlightNumber}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wider text-ink-subtle">
                Arrival flight
              </dt>
              <dd className="tabular-nums mt-1 font-medium text-ink">
                {trip.arrivalDate} · {trip.arrivalFlightNumber}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wider text-ink-subtle">
                Last day you can receive items
              </dt>
              <dd className="tabular-nums mt-1 font-medium text-ink">
                {trip.receivingCutoffDate}
              </dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-xs font-semibold uppercase tracking-wider text-ink-subtle">
                Receiving address
              </dt>
              <dd className="mt-1 whitespace-pre-line text-ink">
                {trip.receivingAddress}
              </dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-xs font-semibold uppercase tracking-wider text-ink-subtle">
                Item conditions and limits
              </dt>
              <dd className="mt-1 whitespace-pre-line text-ink">
                {trip.requirements || "No special restrictions noted."}
              </dd>
            </div>
          </dl>

          <p className="mt-6 border-t border-border pt-4 text-xs leading-5 text-ink-muted">
            We’ll tell you what the item is before you decide. Our team contacts
            you privately before assigning any item to your trip.
          </p>
        </div>
      </main>
    </div>
  );
}

export default function TravelerTripDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-canvas text-sm text-ink-muted">
          Loading trip details…
        </div>
      }
    >
      <TravelerTripDetailContent params={params} />
    </Suspense>
  );
}
