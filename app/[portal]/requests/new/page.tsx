import { and, asc, eq } from "drizzle-orm";
import Link from "next/link";
import { Suspense } from "react";
import { AdminCreateRequestClient } from "@/components/AdminCreateRequestClient";
import { AdminShell } from "@/components/AdminShell";
import { db } from "@/db";
import { profiles } from "@/db/schema";
import { requireAdminPage } from "@/lib/auth/session";
import { buildAdminHref } from "@/lib/config/admin-href";
import { getActiveRouteCountries } from "@/lib/domain/routes";

async function AdminNewRequestContent({
  params,
}: {
  params: Promise<{ portal: string }>;
}) {
  const { portal } = await params;
  const { profile, adminBasePath } = await requireAdminPage(portal);

  const [customers, activeCountries] = await Promise.all([
    db
      .select()
      .from(profiles)
      .where(and(eq(profiles.role, "customer"), eq(profiles.status, "active")))
      .orderBy(asc(profiles.fullName)),
    getActiveRouteCountries(db),
  ]);

  return (
    <AdminShell
      profile={{
        fullName: profile.fullName,
        username: profile.username,
        email: profile.email,
      }}
      adminBasePath={adminBasePath}
    >
      <div className="mb-6 space-y-2">
        <nav aria-label="Breadcrumb" className="text-xs text-[#4B616E]">
          <ol className="flex flex-wrap items-center gap-1.5">
            <li>
              <Link
                href={buildAdminHref(adminBasePath)}
                prefetch={false}
                className="hover:text-[#142D3B] hover:underline"
              >
                Overview
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li>
              <Link
                href={buildAdminHref(adminBasePath, "/requests")}
                prefetch={false}
                className="hover:text-[#142D3B] hover:underline"
              >
                Delivery requests
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li className="font-semibold text-[#142D3B]">New request</li>
          </ol>
        </nav>
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#142D3B]">
            Create request on behalf of customer
          </h1>
          <p className="mt-1 text-sm text-[#4B616E]">
            Only active accounts with the Customer role can own a delivery
            request.
          </p>
        </div>
      </div>

      <AdminCreateRequestClient
        customers={customers}
        homeCountry={activeCountries.home}
        partnerCountries={activeCountries.partners}
        adminBasePath={adminBasePath}
      />
    </AdminShell>
  );
}

export default function AdminNewRequestPage({
  params,
}: {
  params: Promise<{ portal: string }>;
}) {
  return (
    <Suspense fallback={null}>
      <AdminNewRequestContent params={params} />
    </Suspense>
  );
}
