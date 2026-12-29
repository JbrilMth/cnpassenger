import { redirect } from "next/navigation";
import { Suspense } from "react";
import { buildCustomerApplyPath } from "@/lib/auth/redirects";
import { getAuthContext, getHomePathForRole } from "@/lib/auth/session";

async function CustomerEntryRedirect({
  searchParams,
}: {
  searchParams: Promise<{ from?: string; to?: string }>;
}) {
  const params = await searchParams;
  const targetPath = buildCustomerApplyPath(params.from, params.to);
  const ctx = await getAuthContext();
  if (!ctx) {
    redirect(
      `/auth/register?role=customer&next=${encodeURIComponent(targetPath)}`
    );
  }
  if (!ctx.profile) {
    redirect(
      `/onboarding?role=customer&next=${encodeURIComponent(targetPath)}`
    );
  }
  if (ctx.profile.status !== "active") {
    redirect("/auth/sign-in?error=deactivated");
  }
  if (ctx.profile.role === "customer") {
    redirect(targetPath);
  }
  redirect(getHomePathForRole(ctx.profile.role));
  return null;
}

export default function ApplyCustomerEntryPage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string; to?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#F8F6F1] text-sm text-[#4B616E]">
          Opening delivery request…
        </div>
      }
    >
      <CustomerEntryRedirect searchParams={searchParams} />
    </Suspense>
  );
}
