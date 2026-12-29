import { and, eq } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { StatusBadge } from "@/components/StatusBadge";
import { WorkspaceHeader } from "@/components/WorkspaceHeader";
import { db } from "@/db";
import { requests } from "@/db/schema";
import { requireActiveProfile } from "@/lib/auth/session";
import { formatDecimalDisplay } from "@/lib/domain/format";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function CustomerRequestDetailContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { profile } = await requireActiveProfile({
    roles: ["customer"],
    nextPath: `/customer/requests/${id}`,
  });

  if (!UUID_REGEX.test(id)) {
    notFound();
  }

  const [req] = await db
    .select({
      id: requests.id,
      referenceCode: requests.referenceCode,
      pickupCountry: requests.pickupCountry,
      pickupCity: requests.pickupCity,
      pickupAddress: requests.pickupAddress,
      destinationCountry: requests.destinationCountry,
      destinationCity: requests.destinationCity,
      destinationAddress: requests.destinationAddress,
      goodsDescription: requests.goodsDescription,
      requestedWeightKg: requests.requestedWeightKg,
      status: requests.status,
      createdAt: requests.createdAt,
    })
    .from(requests)
    .where(and(eq(requests.id, id), eq(requests.customerProfileId, profile.id)))
    .limit(1);

  if (!req) {
    notFound();
  }

  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <WorkspaceHeader profile={profile} activeSection="workspace" />
      <main className="mx-auto w-full max-w-[760px] flex-1 px-5 py-8 sm:px-6">
        <div className="mb-4">
          <Link
            href="/customer"
            className="text-sm font-medium text-ink-muted hover:text-ink"
          >
            ← Back to My requests
          </Link>
        </div>

        <div className="rounded-xl border border-border bg-surface p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-5">
            <div>
              <span className="tabular-nums font-mono text-lg font-semibold text-accent">
                {req.referenceCode}
              </span>
              <h1 className="mt-1 text-xl font-semibold text-ink">
                {req.pickupCity}, {req.pickupCountry} → {req.destinationCity},{" "}
                {req.destinationCountry}
              </h1>
            </div>
            <StatusBadge status={req.status} />
          </div>

          <dl className="mt-6 grid grid-cols-1 gap-5 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wider text-ink-subtle">
                Requested weight
              </dt>
              <dd className="tabular-nums mt-1 font-semibold text-ink">
                {formatDecimalDisplay(req.requestedWeightKg)} kg
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wider text-ink-subtle">
                Item description
              </dt>
              <dd className="mt-1 whitespace-pre-line text-ink">
                {req.goodsDescription}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wider text-ink-subtle">
                Pickup address
              </dt>
              <dd className="mt-1 whitespace-pre-line text-ink">
                {req.pickupAddress}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wider text-ink-subtle">
                Delivery address
              </dt>
              <dd className="mt-1 whitespace-pre-line text-ink">
                {req.destinationAddress}
              </dd>
            </div>
          </dl>

          <p className="mt-6 border-t border-border pt-4 text-xs leading-5 text-ink-muted">
            Our team reviews routes privately and will reach out on phone,
            WhatsApp, or WeChat if we find a suitable traveler.
          </p>
        </div>
      </main>
    </div>
  );
}

export default function CustomerRequestDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-canvas text-sm text-ink-muted">
          Loading request details…
        </div>
      }
    >
      <CustomerRequestDetailContent params={params} />
    </Suspense>
  );
}
