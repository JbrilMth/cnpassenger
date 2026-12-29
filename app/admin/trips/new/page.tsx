import { and, asc, eq } from "drizzle-orm";
import Link from "next/link";
import { Suspense } from "react";
import { AdminCreateTripClient } from "@/components/AdminCreateTripClient";
import { AdminShell } from "@/components/AdminShell";
import { db } from "@/db";
import { profiles } from "@/db/schema";
import { requireActiveProfile } from "@/lib/auth/session";
import { getActiveRouteCountries } from "@/lib/domain/routes";

async function AdminNewTripContent() {
  const { profile } = await requireActiveProfile({
    roles: ["admin"],
    nextPath: "/admin/trips/new",
  });

  const [travelers, activeCountries] = await Promise.all([
    db
      .select()
      .from(profiles)
      .where(and(eq(profiles.role, "traveler"), eq(profiles.status, "active")))
      .orderBy(asc(profiles.fullName)),
    getActiveRouteCountries(db),
  ]);

  return (
    <AdminShell profile={profile}>
      <div className="mb-6 space-y-2">
        <nav aria-label="Breadcrumb" className="text-xs text-[#4B616E]">
          <ol className="flex flex-wrap items-center gap-1.5">
            <li>
              <Link href="/admin" className="hover:text-[#142D3B] hover:underline">
                Overview
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li>
              <Link
                href="/admin/trips"
                className="hover:text-[#142D3B] hover:underline"
              >
                Traveler trips
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li className="font-semibold text-[#142D3B]">New trip</li>
          </ol>
        </nav>
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#142D3B]">
            Create trip on behalf of traveler
          </h1>
          <p className="mt-1 text-sm text-[#4B616E]">
            Only active accounts with the Traveler role can own a trip.
          </p>
        </div>
      </div>

      <AdminCreateTripClient
        travelers={travelers}
        homeCountry={activeCountries.home}
        partnerCountries={activeCountries.partners}
      />
    </AdminShell>
  );
}

export default function AdminNewTripPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#F8F6F1] text-sm text-[#4B616E]">
          Loading…
        </div>
      }
    >
      <AdminNewTripContent />
    </Suspense>
  );
}
