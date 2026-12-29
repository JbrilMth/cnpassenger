import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AdminCurrencyExchangeDetailClient } from "@/components/AdminCurrencyExchangeDetailClient";
import { AdminShell } from "@/components/AdminShell";
import { db } from "@/db";
import { currencyExchangeRequests } from "@/db/schema";
import { requireAdminPage } from "@/lib/auth/session";
import { sanitizeAdminReturnTo } from "@/lib/config/admin-href";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function AdminCurrencyExchangeDetailContent({
  params,
  searchParams,
}: {
  params: Promise<{ portal: string; id: string }>;
  searchParams: Promise<{ returnTo?: string }>;
}) {
  const { portal, id } = await params;
  const sp = await searchParams;
  const { profile, adminBasePath } = await requireAdminPage(portal);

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

  const safeReturnTo = sanitizeAdminReturnTo(
    sp.returnTo,
    adminBasePath,
    "/currency-exchange"
  );

  return (
    <AdminShell
      profile={{
        fullName: profile.fullName,
        username: profile.username,
        email: profile.email,
      }}
      adminBasePath={adminBasePath}
    >
      <AdminCurrencyExchangeDetailClient
        initialRequest={exchangeRequest}
        returnTo={safeReturnTo}
        adminBasePath={adminBasePath}
      />
    </AdminShell>
  );
}

export default function AdminCurrencyExchangeDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ portal: string; id: string }>;
  searchParams: Promise<{ returnTo?: string }>;
}) {
  return (
    <Suspense fallback={null}>
      <AdminCurrencyExchangeDetailContent
        params={params}
        searchParams={searchParams}
      />
    </Suspense>
  );
}
