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
import { requests } from "@/db/schema";
import { requireActiveProfile } from "@/lib/auth/session";
import { formatDecimalDisplay } from "@/lib/domain/format";

async function CustomerRequestsContent() {
  const { profile } = await requireActiveProfile({
    roles: ["customer"],
    nextPath: "/customer",
  });

  let rows: Array<{
    id: string;
    referenceCode: string;
    pickupCountry: string;
    pickupCity: string;
    destinationCountry: string;
    destinationCity: string;
    requestedWeightKg: string;
    status: (typeof requests.$inferSelect)["status"];
  }> = [];
  let loadError = false;

  try {
    rows = await db
      .select({
        id: requests.id,
        referenceCode: requests.referenceCode,
        pickupCountry: requests.pickupCountry,
        pickupCity: requests.pickupCity,
        destinationCountry: requests.destinationCountry,
        destinationCity: requests.destinationCity,
        requestedWeightKg: requests.requestedWeightKg,
        status: requests.status,
      })
      .from(requests)
      .where(eq(requests.customerProfileId, profile.id))
      .orderBy(desc(requests.createdAt));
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
              My requests
            </h1>
            <p className="mt-1 text-sm text-ink-muted">
              Your private delivery requests and coordination status.
            </p>
          </div>
          <Link
            href="/customer/apply"
            className={buttonClass({ variant: "primary", size: "md" })}
          >
            Send an item
          </Link>
        </div>

        {loadError ? (
          <div className="mt-6">
            <AlertBanner
              tone="error"
              title="We couldn’t load your delivery requests."
              action={
                <Link
                  href="/customer"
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
              title="No delivery requests yet"
              description="Tell us what you need to send to or from China and our team will look for a traveler heading that way."
              action={
                <Link
                  href="/customer/apply"
                  className={buttonClass({ variant: "primary", size: "md" })}
                >
                  Send an item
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
                    <th className="px-4 py-3 text-right">Requested kg</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {rows.map((req) => (
                    <tr
                      key={req.id}
                      className="transition-colors duration-150 hover:bg-surface-subtle"
                    >
                      <td className="px-4 py-3.5 font-mono text-sm font-semibold tabular-nums">
                        <Link
                          href={`/customer/requests/${req.id}`}
                          className="text-accent underline decoration-accent/40 underline-offset-2 hover:text-accent-hover"
                        >
                          {req.referenceCode}
                        </Link>
                      </td>
                      <td className="px-4 py-3.5 text-ink">
                        {req.pickupCity}, {req.pickupCountry} →{" "}
                        {req.destinationCity}, {req.destinationCountry}
                      </td>
                      <td className="tabular-nums px-4 py-3.5 text-right font-medium text-ink">
                        {formatDecimalDisplay(req.requestedWeightKg)} kg
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge status={req.status} />
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <Link
                          href={`/customer/requests/${req.id}`}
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
              {rows.map((req) => (
                <Link
                  key={req.id}
                  href={`/customer/requests/${req.id}`}
                  className="block rounded-xl border border-border bg-surface p-4 transition-colors duration-150 hover:border-navy/40"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="tabular-nums font-mono text-sm font-semibold text-accent">
                      {req.referenceCode}
                    </span>
                    <StatusBadge status={req.status} />
                  </div>
                  <dl className="mt-3 space-y-1.5 text-sm">
                    <div className="flex items-baseline justify-between gap-3">
                      <dt className="text-xs text-ink-muted">Route</dt>
                      <dd className="text-right font-medium text-ink">
                        {req.pickupCity}, {req.pickupCountry} →{" "}
                        {req.destinationCity}, {req.destinationCountry}
                      </dd>
                    </div>
                    <div className="flex items-baseline justify-between gap-3">
                      <dt className="text-xs text-ink-muted">Requested</dt>
                      <dd className="tabular-nums font-semibold text-ink">
                        {formatDecimalDisplay(req.requestedWeightKg)} kg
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

export default function CustomerDashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-canvas text-sm text-ink-muted">
          Loading requests…
        </div>
      }
    >
      <CustomerRequestsContent />
    </Suspense>
  );
}
