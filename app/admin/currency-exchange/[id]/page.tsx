import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { AdminCurrencyExchangeDetailClient } from "@/components/AdminCurrencyExchangeDetailClient";
import { AdminShell } from "@/components/AdminShell";
import { db } from "@/db";
import { currencyExchangeRequests } from "@/db/schema";
import { requireActiveProfile } from "@/lib/auth/session";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function AdminCurrencyExchangeDetailContent({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ returnTo?: string }>;
}) {
  await connection();
  const { id } = await params;
  const sp = await searchParams;

  const { profile } = await requireActiveProfile({
    roles: ["admin"],
    nextPath: `/admin/currency-exchange/${id}`,
  });

  if (!UUID_RE.test(id)) {
    notFound();
  }

  const [exchangeRequest] = await db
    .select()
    .from(currencyExchangeRequests)
    .where(eq(currencyExchangeRequests.id, id))
    .limit(1);

  if (!exchangeRequest) {
    notFound();
  }

  const safeReturnTo =
    sp.returnTo && sp.returnTo.startsWith("/admin")
      ? sp.returnTo
      : "/admin/currency-exchange";

  return (
    <AdminShell profile={profile}>
      <AdminCurrencyExchangeDetailClient
        initialRequest={exchangeRequest}
        returnTo={safeReturnTo}
      />
    </AdminShell>
  );
}

export default function AdminCurrencyExchangeDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ returnTo?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-canvas-ops text-sm text-[#4B616E]">
          Loading exchange request…
        </div>
      }
    >
      <AdminCurrencyExchangeDetailContent
        params={params}
        searchParams={searchParams}
      />
    </Suspense>
  );
}
