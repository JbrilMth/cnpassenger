import { and, desc, eq, ilike, or } from "drizzle-orm";
import Link from "next/link";
import { Suspense } from "react";
import { AdminAccountsClient } from "@/components/AdminAccountsClient";
import {
  AdminPaginationBar,
  paginateList,
} from "@/components/AdminPagination";
import { AdminShell } from "@/components/AdminShell";
import { db } from "@/db";
import { profiles } from "@/db/schema";
import { requireActiveProfile } from "@/lib/auth/session";
import { accountStatusSchema, userRoleSchema } from "@/lib/validation/schemas";

async function AdminAccountsContent({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    role?: string;
    status?: string;
    page?: string;
  }>;
}) {
  const { profile } = await requireActiveProfile({
    roles: ["admin"],
    nextPath: "/admin/accounts",
  });

  const sp = await searchParams;
  const q = sp.q?.trim() || "";
  const role = sp.role?.trim() || "";
  const status = sp.status?.trim() || "";

  const conditions = [];
  if (role && userRoleSchema.safeParse(role).success) {
    conditions.push(eq(profiles.role, role as typeof profiles.$inferSelect.role));
  }
  if (status && accountStatusSchema.safeParse(status).success) {
    conditions.push(
      eq(profiles.status, status as typeof profiles.$inferSelect.status)
    );
  }
  if (q) {
    const pattern = `%${q}%`;
    conditions.push(
      or(
        ilike(profiles.username, pattern),
        ilike(profiles.fullName, pattern),
        ilike(profiles.email, pattern),
        ilike(profiles.phoneE164, pattern),
        ilike(profiles.whatsappE164, pattern),
        ilike(profiles.wechatId, pattern)
      )
    );
  }

  const allRows = await db
    .select()
    .from(profiles)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(profiles.createdAt));

  const pagination = paginateList(allRows, sp.page);

  return (
    <AdminShell profile={profile}>
      <AdminAccountsClient
        key={`${q}|${role}|${status}|${pagination.page}`}
        initialAccounts={pagination.pageItems}
        currentAdminProfileId={profile.id}
        filterControls={
          <form
            method="get"
            className="grid grid-cols-1 gap-3 rounded-lg border border-border bg-white p-4 md:grid-cols-12"
          >
            <input
              type="search"
              name="q"
              defaultValue={q}
              placeholder="Search username, full name, email, phone, or WeChat"
              aria-label="Search accounts"
              className="rounded-md border border-border-strong px-3 py-2 text-sm text-[#142D3B] md:col-span-6"
            />
            <select
              name="role"
              defaultValue={role}
              aria-label="Filter by role"
              className="rounded-md border border-border-strong bg-white px-3 py-2 text-sm text-[#142D3B] md:col-span-2"
            >
              <option value="">All roles</option>
              <option value="traveler">Traveler</option>
              <option value="customer">Customer</option>
              <option value="admin">Admin</option>
            </select>
            <select
              name="status"
              defaultValue={status}
              aria-label="Filter by status"
              className="rounded-md border border-border-strong bg-white px-3 py-2 text-sm text-[#142D3B] md:col-span-2"
            >
              <option value="">All statuses</option>
              <option value="active">Active</option>
              <option value="deactivated">Deactivated</option>
            </select>
            <div className="flex gap-2 md:col-span-2">
              <button
                type="submit"
                className="flex-1 rounded-md bg-[#142D3B] px-3 py-2 text-sm font-medium text-white hover:bg-[#0e202a]"
              >
                Filter
              </button>
              {q || role || status ? (
                <Link
                  href="/admin/accounts"
                  className="rounded-md border border-border-strong px-2.5 py-2 text-xs font-medium text-[#4B616E]"
                >
                  Reset
                </Link>
              ) : null}
            </div>
          </form>
        }
        paginationFooter={
          <AdminPaginationBar
            basePath="/admin/accounts"
            queryParams={{ q, role, status }}
            page={pagination.page}
            totalPages={pagination.totalPages}
            totalItems={pagination.totalItems}
            startIndex={pagination.startIndex}
            endIndex={pagination.endIndex}
          />
        }
      />
    </AdminShell>
  );
}

export default function AdminAccountsPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    role?: string;
    status?: string;
    page?: string;
  }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-canvas-ops text-sm text-[#4B616E]">
          Loading accounts…
        </div>
      }
    >
      <AdminAccountsContent searchParams={searchParams} />
    </Suspense>
  );
}
