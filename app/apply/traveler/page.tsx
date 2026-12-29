import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getAuthContext, getHomePathForRole } from "@/lib/auth/session";

async function TravelerEntryRedirect() {
  const ctx = await getAuthContext();
  if (!ctx) {
    redirect("/auth/register?role=traveler&next=%2Ftraveler%2Fapply");
  }
  if (!ctx.profile) {
    redirect("/onboarding?role=traveler&next=%2Ftraveler%2Fapply");
  }
  if (ctx.profile.status !== "active") {
    redirect("/auth/sign-in?error=deactivated");
  }
  if (ctx.profile.role === "traveler") {
    redirect("/traveler/apply");
  }
  redirect(getHomePathForRole(ctx.profile.role));
  return null;
}

export default function ApplyTravelerEntryPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#F8F6F1] text-sm text-[#4B616E]">
          Opening traveler application…
        </div>
      }
    >
      <TravelerEntryRedirect />
    </Suspense>
  );
}
