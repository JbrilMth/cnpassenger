import Link from "next/link";
import { BrandLogo } from "@/components/BrandLogo";
import { SignOutButton } from "@/components/SignOutButton";
import type { Profile } from "@/db/schema";

export function WorkspaceHeader({
  profile,
  activeSection = "workspace",
}: {
  profile: Pick<Profile, "role" | "username">;
  activeSection?: "workspace" | "profile";
}) {
  const showWorkspaceLink = profile.role !== "admin";
  const homeHref = profile.role === "traveler" ? "/traveler" : "/customer";
  const homeLabel = profile.role === "traveler" ? "My trips" : "My requests";

  return (
    <header className="border-b border-border bg-surface">
      <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-3 px-5 py-3 sm:px-6 lg:px-8">
        <div className="flex items-center gap-5 sm:gap-6">
          <Link
            href="/"
            className="inline-flex shrink-0 items-center rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
          >
            <BrandLogo size="sm" priority />
          </Link>
          <nav
            aria-label="Workspace navigation"
            className="flex items-center gap-4 text-sm sm:gap-5"
          >
            {showWorkspaceLink ? (
              <Link
                href={homeHref}
                aria-current={
                  activeSection === "workspace" ? "page" : undefined
                }
                className={`inline-flex min-h-[40px] items-center font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-focus ${
                  activeSection === "workspace"
                    ? "text-accent underline decoration-2 underline-offset-8"
                    : "text-ink-muted hover:text-ink"
                }`}
              >
                {homeLabel}
              </Link>
            ) : null}
            <Link
              href="/profile"
              aria-current={activeSection === "profile" ? "page" : undefined}
              className={`inline-flex min-h-[40px] items-center font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-focus ${
                activeSection === "profile"
                  ? "text-accent underline decoration-2 underline-offset-8"
                  : "text-ink-muted hover:text-ink"
              }`}
            >
              Contact profile
            </Link>
          </nav>
        </div>

        <div className="flex items-center gap-3">
          <span className="hidden text-xs font-medium text-ink-muted sm:inline">
            @{profile.username}
          </span>
          <SignOutButton />
        </div>
      </div>
    </header>
  );
}
