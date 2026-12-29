import Link from "next/link";
import { Suspense } from "react";
import { BrandLogo } from "@/components/BrandLogo";
import {
  getAuthContext,
  getPublicHeaderStateFromContext,
} from "@/lib/auth/session";
import { getPublicSupportEmail } from "@/lib/config/site";

async function FooterAccountLink() {
  const ctx = await getAuthContext();
  const state = getPublicHeaderStateFromContext(ctx);
  const href = state.workspaceHref ?? "/auth/sign-in";
  const label = state.workspaceLabel ?? "Sign in";
  return (
    <Link
      href={href}
      className="hover:text-ink hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
    >
      {label}
    </Link>
  );
}

export function PublicFooter() {
  const supportEmail = getPublicSupportEmail();

  return (
    <footer className="border-t border-border bg-surface-subtle">
      <div className="mx-auto max-w-[1200px] px-5 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-8 md:flex-row md:items-center">
          <div className="space-y-2">
            <BrandLogo href="/" size="sm" />
            {supportEmail ? (
              <p className="text-sm text-ink-muted">
                Support:{" "}
                <a
                  href={`mailto:${supportEmail}`}
                  className="font-medium text-ink underline hover:text-accent"
                >
                  {supportEmail}
                </a>
              </p>
            ) : null}
          </div>

          <nav
            aria-label="Footer"
            className="grid grid-cols-2 gap-x-10 gap-y-2.5 text-sm font-medium text-ink-muted sm:grid-cols-3"
          >
            <Link
              href="/send-an-item"
              className="hover:text-ink hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
            >
              Send an item
            </Link>
            <Link
              href="/for-travelers"
              className="hover:text-ink hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
            >
              For travelers
            </Link>
            <Link
              href="/currency-exchange"
              className="hover:text-ink hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
            >
              Exchange RMB
            </Link>
            <Suspense
              fallback={
                <Link href="/auth/sign-in" className="hover:text-ink hover:underline">
                  Sign in
                </Link>
              }
            >
              <FooterAccountLink />
            </Suspense>
            <Link
              href="/privacy"
              className="hover:text-ink hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
            >
              Privacy notice
            </Link>
          </nav>
        </div>
      </div>
    </footer>
  );
}
