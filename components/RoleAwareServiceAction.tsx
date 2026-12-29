import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { SignOutButton } from "@/components/SignOutButton";
import { buttonClass, textLinkClass } from "@/components/ui/primitives";
import { getAuthContext, getHomePathForRole } from "@/lib/auth/session";

export interface RoleAwareServiceActionProps {
  targetRole: "customer" | "traveler";
  ctaLabel: string;
  guestHelper: string;
}

const PRIMARY_BTN_CLASS = buttonClass({ variant: "primary", size: "md" });

export async function RoleAwareServiceAction({
  targetRole,
  ctaLabel,
  guestHelper,
}: RoleAwareServiceActionProps) {
  const ctx = await getAuthContext();
  const applyEntryHref =
    targetRole === "customer" ? "/apply/customer" : "/apply/traveler";
  const formHref =
    targetRole === "customer" ? "/customer/apply" : "/traveler/apply";
  const matchingDashboardLabel =
    targetRole === "customer" ? "View my requests" : "View my trips";
  const matchingDashboardHref =
    targetRole === "customer" ? "/customer" : "/traveler";

  if (!ctx || !ctx.profile || ctx.profile.status !== "active") {
    const helperText =
      !ctx || ctx.profile?.status === "deactivated"
        ? guestHelper
        : "Finish your contact details next, then go straight to the form.";

    return (
      <div className="space-y-2.5">
        <div>
          <Link href={applyEntryHref} className={PRIMARY_BTN_CLASS}>
            {ctaLabel}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
        <p className="text-sm text-ink-muted">{helperText}</p>
      </div>
    );
  }

  if (ctx.profile.role === targetRole) {
    return (
      <div className="space-y-2.5">
        <div>
          <Link href={formHref} className={PRIMARY_BTN_CLASS}>
            {ctaLabel}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
        <p className="text-sm text-ink-muted">
          Signed in as @{ctx.profile.username}.{" "}
          <Link href={matchingDashboardHref} className={textLinkClass}>
            {matchingDashboardLabel}
          </Link>
        </p>
      </div>
    );
  }

  const currentWorkspaceHref = getHomePathForRole(ctx.profile.role);
  const currentWorkspaceLabel =
    ctx.profile.role === "admin"
      ? "My account"
      : ctx.profile.role === "traveler"
        ? "Go to My Trips"
        : "Go to My Requests";
  const neededRoleWord = targetRole === "customer" ? "customer" : "traveler";

  return (
    <div className="max-w-xl rounded-lg border border-border bg-surface p-4 sm:p-5">
      <p className="text-sm font-semibold text-ink">
        {ctx.profile.role === "admin"
          ? `You’re signed in as @${ctx.profile.username}`
          : `You’re signed in with a ${ctx.profile.role} account (@${ctx.profile.username})`}
      </p>
      <p className="mt-1 text-sm leading-6 text-ink-muted">
        {targetRole === "customer"
          ? "Delivery requests use a customer account."
          : "Trips use a traveler account."}{" "}
        Open your current workspace below, or sign out to use a {neededRoleWord}{" "}
        account.
      </p>
      <div className="mt-3.5 flex flex-wrap items-center gap-3">
        <Link href={currentWorkspaceHref} className={PRIMARY_BTN_CLASS}>
          {currentWorkspaceLabel}
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
        <SignOutButton
          className={buttonClass({ variant: "secondary", size: "md" })}
        />
      </div>
    </div>
  );
}

export function RoleAwareServiceActionFallback({
  targetRole,
  ctaLabel,
  guestHelper,
}: RoleAwareServiceActionProps) {
  const applyEntryHref =
    targetRole === "customer" ? "/apply/customer" : "/apply/traveler";

  return (
    <div className="space-y-2.5">
      <div>
        <Link href={applyEntryHref} className={PRIMARY_BTN_CLASS}>
          {ctaLabel}
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>
      <p className="text-sm text-ink-muted">{guestHelper}</p>
    </div>
  );
}
