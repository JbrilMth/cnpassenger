"use client";

import {
  ArrowLeftRight,
  ChevronDown,
  Globe,
  LayoutDashboard,
  Menu,
  Package,
  PanelLeftClose,
  PanelLeftOpen,
  Plane,
  Search,
  Truck,
  User,
  Users,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { AdminBasePathProvider } from "@/components/AdminBasePathContext";
import { BrandLogo } from "@/components/BrandLogo";
import { SignOutButton } from "@/components/SignOutButton";
import type { Profile } from "@/db/schema";
import { buildAdminHref } from "@/lib/config/admin-href";

interface AdminNavItem {
  subpath: string;
  label: string;
  exact: boolean;
  group: "operations" | "settings";
  icon: React.ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
}

const NAV_ITEMS: AdminNavItem[] = [
  {
    subpath: "",
    label: "Overview",
    exact: true,
    group: "operations",
    icon: LayoutDashboard,
  },
  {
    subpath: "/requests",
    label: "Delivery requests",
    exact: false,
    group: "operations",
    icon: Package,
  },
  {
    subpath: "/trips",
    label: "Traveler trips",
    exact: false,
    group: "operations",
    icon: Plane,
  },
  {
    subpath: "/shipments",
    label: "Shipments",
    exact: false,
    group: "operations",
    icon: Truck,
  },
  {
    subpath: "/currency-exchange",
    label: "Currency exchange",
    exact: false,
    group: "operations",
    icon: ArrowLeftRight,
  },
  {
    subpath: "/countries",
    label: "Countries",
    exact: false,
    group: "settings",
    icon: Globe,
  },
  {
    subpath: "/accounts",
    label: "Accounts",
    exact: false,
    group: "settings",
    icon: Users,
  },
];

export function AdminShell({
  profile,
  adminBasePath,
  children,
}: {
  profile: Pick<Profile, "fullName" | "username" | "email">;
  adminBasePath: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();

  const [drawerOpenAtPath, setDrawerOpenAtPath] = useState<string | null>(null);
  const [accountMenuOpenAtPath, setAccountMenuOpenAtPath] = useState<
    string | null
  >(null);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [refQuery, setRefQuery] = useState("");
  const [refBusy, setRefBusy] = useState(false);
  const [refError, setRefError] = useState<string | null>(null);

  const drawerOpen = drawerOpenAtPath === pathname;
  const accountMenuOpen = accountMenuOpenAtPath === pathname;

  const accountMenuRef = useRef<HTMLDivElement>(null);
  const accountTriggerRef = useRef<HTMLButtonElement>(null);
  const drawerTriggerRef = useRef<HTMLButtonElement>(null);
  const refInputId = useId();
  const accountMenuId = useId();

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (
        accountMenuRef.current &&
        !accountMenuRef.current.contains(e.target as Node)
      ) {
        setAccountMenuOpenAtPath(null);
      }
    }
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        if (drawerOpen) {
          setDrawerOpenAtPath(null);
          drawerTriggerRef.current?.focus();
        } else if (accountMenuOpen) {
          setAccountMenuOpenAtPath(null);
          accountTriggerRef.current?.focus();
        }
        setRefError(null);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleKey);
    };
  }, [drawerOpen, accountMenuOpen]);

  async function handleReferenceLookup(e: React.FormEvent) {
    e.preventDefault();
    const q = refQuery.trim();
    if (!q || refBusy) return;

    setRefBusy(true);
    setRefError(null);
    try {
      const res = await fetch(
        `/api/admin/lookup?ref=${encodeURIComponent(q)}`,
        { cache: "no-store" }
      );
      const body = (await res.json().catch(() => null)) as {
        href?: string;
        error?: string;
      } | null;

      if (!res.ok || !body?.href) {
        setRefError(
          body?.error || "No matching RD, EWT, SHP, or FX record found."
        );
        return;
      }

      setRefQuery("");
      setRefError(null);
      router.push(body.href);
    } catch {
      setRefError("Could not search right now. Please try again.");
    } finally {
      setRefBusy(false);
    }
  }

  function renderNavLinks(
    options: { collapsed?: boolean; onNavigate?: () => void } = {}
  ) {
    const { collapsed = false, onNavigate } = options;
    const opsItems = NAV_ITEMS.filter((item) => item.group === "operations");
    const settingItems = NAV_ITEMS.filter((item) => item.group === "settings");

    function renderItem(item: AdminNavItem) {
      const href = buildAdminHref(adminBasePath, item.subpath);
      const active = item.exact
        ? pathname === href
        : pathname === href || pathname.startsWith(`${href}/`);
      const Icon = item.icon;
      return (
        <Link
          key={href}
          href={href}
          prefetch={false}
          onClick={onNavigate}
          aria-current={active ? "page" : undefined}
          aria-label={collapsed ? item.label : undefined}
          title={collapsed ? item.label : undefined}
          className={`flex min-h-[40px] items-center rounded-r-md border-l-4 py-2 text-sm transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus ${
            collapsed ? "justify-center px-2" : "gap-2.5 px-3"
          } ${
            active
              ? "border-accent bg-accent-tint font-semibold text-ink"
              : "border-transparent font-medium text-ink-muted hover:bg-surface-subtle hover:text-ink"
          }`}
        >
          <Icon
            className={`h-4 w-4 shrink-0 ${
              active ? "text-accent" : "text-ink-subtle"
            }`}
            aria-hidden={true}
          />
          {collapsed ? null : <span className="truncate">{item.label}</span>}
        </Link>
      );
    }

    return (
      <div className="space-y-1">
        <div className="space-y-0.5">{opsItems.map(renderItem)}</div>
        <div className="my-3 border-t border-border" role="separator" />
        <div className="space-y-0.5">{settingItems.map(renderItem)}</div>
      </div>
    );
  }

  return (
    <AdminBasePathProvider basePath={adminBasePath}>
    <div className="flex min-h-screen flex-col bg-canvas-ops text-ink">
      {/* Slim white operational top bar */}
      <header className="sticky top-0 z-30 border-b border-border bg-surface">
        <div className="flex h-14 items-center justify-between gap-3 px-4 lg:px-6">
          {/* Left: drawer button (mobile) + CNPassengers wordmark */}
          <div className="flex items-center gap-2.5">
            <button
              ref={drawerTriggerRef}
              type="button"
              onClick={() => setDrawerOpenAtPath(pathname)}
              aria-label="Open navigation menu"
              aria-expanded={drawerOpen}
              className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-md border border-border-strong bg-surface text-ink hover:bg-surface-subtle lg:hidden"
            >
              <Menu className="h-4 w-4" aria-hidden="true" />
            </button>

            <Link
              href={buildAdminHref(adminBasePath)}
              prefetch={false}
              className="flex shrink-0 items-center gap-2 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
            >
              <BrandLogo size="sm" priority />
              <span className="hidden rounded border border-border bg-canvas px-1.5 py-0.5 text-[11px] font-medium text-ink-muted sm:inline-block">
                Admin
              </span>
            </Link>
          </div>

          {/* Center: Find by reference (desktop & tablet inline) */}
          <div className="relative hidden max-w-md flex-1 md:block">
            <form onSubmit={handleReferenceLookup} className="relative">
              <label htmlFor={refInputId} className="sr-only">
                Find by reference
              </label>
              <Search
                className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-ink-subtle"
                aria-hidden="true"
              />
              <input
                id={refInputId}
                type="search"
                value={refQuery}
                onChange={(e) => {
                  setRefQuery(e.target.value);
                  if (refError) setRefError(null);
                }}
                placeholder="Find by reference (RD, EWT, SHP, FX)…"
                className="h-9 w-full rounded-md border border-border-strong bg-surface-subtle pl-9 pr-16 text-xs text-ink placeholder:text-ink-subtle focus:border-focus focus:bg-surface focus:outline-none"
              />
              <button
                type="submit"
                disabled={refBusy || !refQuery.trim()}
                className="absolute right-1.5 top-1.5 cursor-pointer rounded bg-navy px-2 py-1 text-[11px] font-medium text-white hover:bg-navy-hover disabled:opacity-40"
              >
                {refBusy ? "…" : "Open"}
              </button>
            </form>
            {refError ? (
              <div
                role="alert"
                className="absolute left-0 right-0 z-40 mt-1 rounded-md border border-danger-border bg-danger-bg px-3 py-2 text-xs text-danger-text shadow-md"
              >
                {refError}
              </div>
            ) : null}
          </div>

          {/* Right: Account menu */}
          <div ref={accountMenuRef} className="relative">
            <button
              ref={accountTriggerRef}
              type="button"
              aria-expanded={accountMenuOpen}
              aria-controls={accountMenuId}
              onClick={() =>
                setAccountMenuOpenAtPath((prev) =>
                  prev === pathname ? null : pathname
                )
              }
              className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-md border border-border-strong bg-surface px-2.5 py-1.5 text-xs font-medium text-ink transition-colors duration-150 hover:bg-surface-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
            >
              <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-accent-tint text-[11px] font-semibold text-accent">
                <User className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
              <span className="hidden max-w-32 truncate sm:inline">
                {profile.fullName}
              </span>
              <ChevronDown
                className={`h-3.5 w-3.5 text-ink-subtle transition-transform duration-150 ${
                  accountMenuOpen ? "rotate-180" : ""
                }`}
                aria-hidden="true"
              />
            </button>

            {accountMenuOpen ? (
              <div
                id={accountMenuId}
                role="menu"
                className="absolute right-0 z-40 mt-1.5 w-64 rounded-lg border border-border-strong bg-surface p-3 shadow-lg"
              >
                <div className="border-b border-border pb-2.5">
                  <p className="truncate text-sm font-semibold text-ink">
                    {profile.fullName}
                  </p>
                  <p className="truncate text-xs text-ink-muted">
                    @{profile.username} · {profile.email}
                  </p>
                </div>
                <div className="mt-2 space-y-1">
                  <Link
                    href="/"
                    role="menuitem"
                    onClick={() => setAccountMenuOpenAtPath(null)}
                    className="block rounded-md px-2.5 py-1.5 text-xs font-medium text-ink hover:bg-surface-subtle"
                  >
                    View public site
                  </Link>
                  <Link
                    href={buildAdminHref(adminBasePath, "/accounts")}
                    prefetch={false}
                    role="menuitem"
                    onClick={() => setAccountMenuOpenAtPath(null)}
                    className="block rounded-md px-2.5 py-1.5 text-xs font-medium text-ink hover:bg-surface-subtle"
                  >
                    Manage accounts
                  </Link>
                </div>
                <div className="mt-2 border-t border-border pt-2">
                  <SignOutButton className="w-full cursor-pointer rounded-md border border-border-strong bg-surface px-3 py-1.5 text-left text-xs font-semibold text-danger-text hover:bg-danger-bg disabled:opacity-60" />
                </div>
              </div>
            ) : null}
          </div>
        </div>

        {/* Mobile compact reference lookup strip */}
        <div className="border-t border-border bg-surface px-4 py-2 md:hidden">
          <form onSubmit={handleReferenceLookup} className="relative">
            <label htmlFor={`${refInputId}-mobile`} className="sr-only">
              Find by reference
            </label>
            <Search
              className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-ink-subtle"
              aria-hidden="true"
            />
            <input
              id={`${refInputId}-mobile`}
              type="search"
              value={refQuery}
              onChange={(e) => {
                setRefQuery(e.target.value);
                if (refError) setRefError(null);
              }}
              placeholder="Find by reference (RD, EWT, SHP, FX)…"
              className="h-9 w-full rounded-md border border-border-strong bg-surface-subtle pl-8 pr-14 text-xs text-ink placeholder:text-ink-subtle focus:border-focus focus:bg-surface focus:outline-none"
            />
            <button
              type="submit"
              disabled={refBusy || !refQuery.trim()}
              className="absolute right-1 top-1.5 cursor-pointer rounded bg-navy px-2 py-1 text-[11px] font-medium text-white disabled:opacity-40"
            >
              Open
            </button>
          </form>
          {refError ? (
            <p role="alert" className="mt-1.5 text-xs text-danger-text">
              {refError}
            </p>
          ) : null}
        </div>
      </header>

      <div className="flex flex-1">
        {/* Compact white desktop sidebar (collapsible) */}
        <aside
          className={`hidden shrink-0 flex-col border-r border-border bg-surface py-4 transition-all duration-150 lg:flex ${
            sidebarCollapsed ? "w-16 px-2" : "w-60 px-3"
          }`}
        >
          {sidebarCollapsed ? (
            <div className="mb-3 flex justify-center border-b border-border pb-3">
              <BrandLogo
                variant="icon"
                size="md"
                href={buildAdminHref(adminBasePath)}
              />
            </div>
          ) : null}

          <nav aria-label="Admin sections" className="flex-1">
            {renderNavLinks({ collapsed: sidebarCollapsed })}
          </nav>

          <div className="mt-4 border-t border-border pt-3">
            <button
              type="button"
              onClick={() => setSidebarCollapsed((prev) => !prev)}
              aria-expanded={!sidebarCollapsed}
              aria-label={
                sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"
              }
              className={`flex min-h-[36px] w-full cursor-pointer items-center rounded-md border border-border bg-surface py-1.5 text-xs font-medium text-ink-muted transition-colors duration-150 hover:bg-surface-subtle hover:text-ink ${
                sidebarCollapsed ? "justify-center px-2" : "gap-2 px-3"
              }`}
            >
              {sidebarCollapsed ? (
                <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
              ) : (
                <>
                  <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
                  <span>Collapse</span>
                </>
              )}
            </button>
          </div>
        </aside>

        {/* Mobile navigation drawer */}
        {drawerOpen ? (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <div
              className="fixed inset-0 bg-navy/35"
              aria-hidden="true"
              onClick={() => {
                setDrawerOpenAtPath(null);
                drawerTriggerRef.current?.focus();
              }}
            />
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Admin navigation"
              className="relative z-10 flex w-72 max-w-[85vw] flex-col border-r border-border bg-surface shadow-xl"
            >
              <div className="flex h-14 items-center justify-between border-b border-border px-4">
                <BrandLogo size="sm" />
                <button
                  type="button"
                  onClick={() => {
                    setDrawerOpenAtPath(null);
                    drawerTriggerRef.current?.focus();
                  }}
                  aria-label="Close navigation menu"
                  className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-md border border-border-strong text-ink-muted hover:bg-surface-subtle"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
              <nav
                aria-label="Mobile admin sections"
                className="flex-1 overflow-y-auto px-3 py-4"
              >
                {renderNavLinks({
                  onNavigate: () => setDrawerOpenAtPath(null),
                })}
              </nav>
            </div>
          </div>
        ) : null}

        <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-7xl">{children}</div>
        </main>
      </div>
    </div>
    </AdminBasePathProvider>
  );
}
