import Link from "next/link";

export const ADMIN_PAGE_SIZE = 20;

export function paginateList<T>(
  items: T[],
  rawPage: number | string | undefined,
  pageSize = ADMIN_PAGE_SIZE
): {
  pageItems: T[];
  page: number;
  totalPages: number;
  totalItems: number;
  startIndex: number;
  endIndex: number;
} {
  const totalItems = items.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const parsed = Number(rawPage);
  const page =
    Number.isFinite(parsed) && parsed >= 1
      ? Math.min(Math.floor(parsed), totalPages)
      : 1;
  const offset = (page - 1) * pageSize;
  const pageItems = items.slice(offset, offset + pageSize);
  return {
    pageItems,
    page,
    totalPages,
    totalItems,
    startIndex: totalItems === 0 ? 0 : offset + 1,
    endIndex: offset + pageItems.length,
  };
}

export function AdminPaginationBar({
  basePath,
  queryParams,
  page,
  totalPages,
  totalItems,
  startIndex,
  endIndex,
}: {
  basePath: string;
  queryParams: Record<string, string | undefined>;
  page: number;
  totalPages: number;
  totalItems: number;
  startIndex: number;
  endIndex: number;
}) {
  if (totalItems === 0 || totalPages <= 1) return null;

  function buildHref(targetPage: number) {
    const params = new URLSearchParams();
    for (const [k, v] of Object.entries(queryParams)) {
      if (v && k !== "page") params.set(k, v);
    }
    if (targetPage > 1) params.set("page", String(targetPage));
    const qs = params.toString();
    return qs ? `${basePath}?${qs}` : basePath;
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-surface px-4 py-3 text-xs text-ink-muted">
      <p className="tabular-nums">
        Showing <strong className="text-ink">{startIndex}</strong>–
        <strong className="text-ink">{endIndex}</strong> of{" "}
        <strong className="text-ink">{totalItems}</strong>
      </p>

      <div className="flex items-center gap-2">
        {page > 1 ? (
          <Link
            href={buildHref(page - 1)}
            prefetch={false}
            className="rounded-md border border-border-strong bg-surface px-3 py-1.5 font-medium text-ink hover:bg-surface-subtle"
          >
            Previous
          </Link>
        ) : (
          <span className="cursor-not-allowed rounded-md border border-border bg-surface-subtle px-3 py-1.5 text-ink-subtle/60">
            Previous
          </span>
        )}

        <span className="tabular-nums px-1 font-medium text-ink">
          Page {page} of {totalPages}
        </span>

        {page < totalPages ? (
          <Link
            href={buildHref(page + 1)}
            prefetch={false}
            className="rounded-md border border-border-strong bg-surface px-3 py-1.5 font-medium text-ink hover:bg-surface-subtle"
          >
            Next
          </Link>
        ) : (
          <span className="cursor-not-allowed rounded-md border border-border bg-surface-subtle px-3 py-1.5 text-ink-subtle/60">
            Next
          </span>
        )}
      </div>
    </div>
  );
}
