import { Suspense } from "react";
import { PublicHeader } from "@/components/PublicHeader";
import {
  getAuthContext,
  getPublicHeaderStateFromContext,
} from "@/lib/auth/session";

async function DynamicPublicHeader() {
  const ctx = await getAuthContext();
  const state = getPublicHeaderStateFromContext(ctx);
  return (
    <PublicHeader
      workspaceHref={state.workspaceHref}
      workspaceLabel={state.workspaceLabel}
    />
  );
}

export function PublicSiteHeader() {
  return (
    <Suspense fallback={<PublicHeader />}>
      <DynamicPublicHeader />
    </Suspense>
  );
}
