import { and, asc, desc, eq, ilike, or } from "drizzle-orm";
import { Suspense } from "react";
import { AdminCurrencyExchangeClient } from "@/components/AdminCurrencyExchangeClient";
import {
  AdminPaginationBar,
  paginateList,
} from "@/components/AdminPagination";
import { AdminShell } from "@/components/AdminShell";
import { db } from "@/db";
import { currencies, currencyExchangeRequests } from "@/db/schema";
import { requireAdminPage } from "@/lib/auth/session";
import { buildAdminHref } from "@/lib/config/admin-href";
import { exchangeStatusSchema } from "@/lib/validation/schemas";

async function AdminCurrencyExchangeContent({
  params,
  searchParams,
}: {
  params: Promise<{ portal: string }>;
  searchParams: Promise<{
    q?: string;
    status?: string;
    direction?: string;
    page?: string;
  }>;
}) {
  const { portal } = await params;
  const { profile, adminBasePath } = await requireAdminPage(portal);

  const sp = await searchParams;
  const q = sp.q?.trim() || "";
  const status = sp.status?.trim() || "";
  const direction = sp.direction?.trim() || "";

  const conditions = [];
  if (status && exchangeStatusSchema.safeParse(status).success) {
    conditions.push(
      eq(
        currencyExchangeRequests.status,
        status as typeof currencyExchangeRequests.$inferSelect.status
      )
    );
  }
  if (direction === "TO_RMB") {
    conditions.push(eq(currencyExchangeRequests.targetCurrencyCode, "CNY"));
  } else if (direction === "FROM_RMB") {
    conditions.push(eq(currencyExchangeRequests.sourceCurrencyCode, "CNY"));
  }
  if (q) {
    const pattern = `%${q}%`;
    conditions.push(
      or(
        ilike(currencyExchangeRequests.referenceCode, pattern),
        ilike(currencyExchangeRequests.sourceCurrencyCode, pattern),
        ilike(currencyExchangeRequests.targetCurrencyCode, pattern),
        ilike(currencyExchangeRequests.wechatId, pattern),
        ilike(currencyExchangeRequests.whatsappE164, pattern)
      )
    );
  }

  let filteredRequests: (typeof currencyExchangeRequests.$inferSelect)[] = [];
  let allRequestsForCounts: Array<{
    status: (typeof currencyExchangeRequests.$inferSelect)["status"];
  }> = [];
  let currenciesList: (typeof currencies.$inferSelect)[] = [];
  let loadError = false;

  try {
    [filteredRequests, allRequestsForCounts, currenciesList] =
      await Promise.all([
        db
          .select()
          .from(currencyExchangeRequests)
          .where(conditions.length > 0 ? and(...conditions) : undefined)
          .orderBy(desc(currencyExchangeRequests.createdAt)),
        db
          .select({ status: currencyExchangeRequests.status })
          .from(currencyExchangeRequests),
        db
          .select()
          .from(currencies)
          .orderBy(
            desc(currencies.isBase),
            desc(currencies.enabled),
            asc(currencies.code)
          ),
      ]);
  } catch {
    loadError = true;
  }

  const pagination = paginateList(filteredRequests, sp.page);
  const exchangeBase = buildAdminHref(adminBasePath, "/currency-exchange");

  const currentQuery = new URLSearchParams();
  if (q) currentQuery.set("q", q);
  if (status) currentQuery.set("status", status);
  if (direction) currentQuery.set("direction", direction);
  if (pagination.page > 1) currentQuery.set("page", String(pagination.page));
  const returnTo = currentQuery.toString()
    ? `${exchangeBase}?${currentQuery.toString()}`
    : exchangeBase;

  const statusCounts = {
    New: allRequestsForCounts.filter((r) => r.status === "New").length,
    Contacted: allRequestsForCounts.filter((r) => r.status === "Contacted")
      .length,
    Completed: allRequestsForCounts.filter((r) => r.status === "Completed")
      .length,
  };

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
        <AdminCurrencyExchangeClient
          key={returnTo}
          initialRequests={pagination.pageItems}
          initialCurrencies={currenciesList}
          initialFilters={{ q, status, direction }}
          statusCounts={statusCounts}
          totalFilteredCount={filteredRequests.length}
          returnTo={returnTo}
          loadError={loadError}
          adminBasePath={adminBasePath}
        />
        <AdminPaginationBar
          basePath={exchangeBase}
          queryParams={{ q, status, direction }}
          page={pagination.page}
          totalPages={pagination.totalPages}
          totalItems={pagination.totalItems}
          startIndex={pagination.startIndex}
          endIndex={pagination.endIndex}
        />
      </div>
    </AdminShell>
  );
}

export default function AdminCurrencyExchangePage({
  params,
  searchParams,
}: {
  params: Promise<{ portal: string }>;
  searchParams: Promise<{
    q?: string;
    status?: string;
    direction?: string;
    page?: string;
  }>;
}) {
  return (
    <Suspense fallback={null}>
      <AdminCurrencyExchangeContent
        params={params}
        searchParams={searchParams}
      />
    </Suspense>
  );
}
