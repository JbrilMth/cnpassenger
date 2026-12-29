import { Suspense } from "react";
import { ProfileSettingsForm } from "@/components/ProfileSettingsForm";
import { WorkspaceHeader } from "@/components/WorkspaceHeader";
import { requireActiveProfile } from "@/lib/auth/session";

async function ProfileContent() {
  const { profile } = await requireActiveProfile({
    nextPath: "/profile",
  });

  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <WorkspaceHeader profile={profile} activeSection="profile" />
      <main className="mx-auto w-full max-w-[760px] flex-1 px-5 py-8 sm:px-6">
        <ProfileSettingsForm profile={profile} />
      </main>
    </div>
  );
}

export default function ProfilePage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-canvas text-sm text-ink-muted">
          Loading profile…
        </div>
      }
    >
      <ProfileContent />
    </Suspense>
  );
}
