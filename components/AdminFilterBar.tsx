"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { buttonClass, fieldClass } from "@/components/ui/primitives";
import { APPLICATION_STATUSES } from "@/lib/constants/locations";

export function AdminFilterBar({
  storageKey,
  placeholder = "Search reference, username, name, or phone",
}: {
  storageKey: string;
  placeholder?: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [q, setQ] = useState(searchParams.get("q") ?? "");
  const [route, setRoute] = useState(searchParams.get("route") ?? "");
  const [status, setStatus] = useState(searchParams.get("status") ?? "");

  // Restore scroll position when navigating back to the list with filters
  useEffect(() => {
    const saved = sessionStorage.getItem(`scroll:${storageKey}`);
    if (saved) {
      const y = Number(saved);
      if (Number.isFinite(y)) {
        window.scrollTo(0, y);
      }
      sessionStorage.removeItem(`scroll:${storageKey}`);
    }
  }, [storageKey]);

  function applyFilters(e: React.FormEvent) {
    e.preventDefault();
    const params = new URLSearchParams();
    if (q.trim()) params.set("q", q.trim());
    if (route.trim()) params.set("route", route.trim());
    if (status) params.set("status", status);
    const qs = params.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname);
  }

  function clearFilters() {
    setQ("");
    setRoute("");
    setStatus("");
    router.push(pathname);
  }

  return (
    <form
      onSubmit={applyFilters}
      className="grid grid-cols-1 gap-3 rounded-lg border border-border bg-surface p-4 md:grid-cols-12"
    >
      <div className="md:col-span-5">
        <label htmlFor="admin-q" className="sr-only">
          Search
        </label>
        <input
          id="admin-q"
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={placeholder}
          className={fieldClass({ compact: true })}
        />
      </div>

      <div className="md:col-span-3">
        <label htmlFor="admin-route" className="sr-only">
          Filter by country or city
        </label>
        <input
          id="admin-route"
          type="text"
          value={route}
          onChange={(e) => setRoute(e.target.value)}
          placeholder="City or country (e.g., China)"
          className={fieldClass({ compact: true })}
        />
      </div>

      <div className="md:col-span-2">
        <label htmlFor="admin-status" className="sr-only">
          Filter by status
        </label>
        <select
          id="admin-status"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className={fieldClass({ compact: true })}
        >
          <option value="">All statuses</option>
          {APPLICATION_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      <div className="flex gap-2 md:col-span-2">
        <button
          type="submit"
          className={`flex-1 ${buttonClass({ variant: "navy", size: "sm" })}`}
        >
          Filter
        </button>
        {q || route || status ? (
          <button
            type="button"
            onClick={clearFilters}
            className={buttonClass({ variant: "secondary", size: "sm" })}
          >
            Reset
          </button>
        ) : null}
      </div>
    </form>
  );
}

export function ScrollSaveLink({
  href,
  storageKey,
  className,
  children,
}: {
  href: string;
  storageKey: string;
  className?: string;
  children: React.ReactNode;
}) {
  const router = useRouter();

  return (
    <a
      href={href}
      onClick={(e) => {
        e.preventDefault();
        sessionStorage.setItem(`scroll:${storageKey}`, String(window.scrollY));
        router.push(href);
      }}
      className={className}
    >
      {children}
    </a>
  );
}
