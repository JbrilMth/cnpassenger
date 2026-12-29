import { Suspense } from "react";
import { ProfileSettingsForm } from "@/components/ProfileSettingsForm";
import { WorkspaceHeader } from "@/components/WorkspaceHeader";
import { requireActiveProfile } from "@/lib/auth/session";

async function ProfileContent() {
  const { profile } = await requireActiveProfile({
    nextPath: "/profile",
  });

  const editableProfile = {
    email: profile.email,
    role: profile.role,
    username: profile.username,
    fullName: profile.fullName,
    phoneCode: profile.phoneCode,
    phoneNumber: profile.phoneNumber,
    whatsappSameAsPhone: profile.whatsappSameAsPhone,
    whatsappCode: profile.whatsappCode,
    whatsappNumber: profile.whatsappNumber,
    wechatId: profile.wechatId,
  };

  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <WorkspaceHeader
        profile={{ role: profile.role, username: profile.username }}
        activeSection="profile"
      />
      <main className="mx-auto w-full max-w-[760px] flex-1 px-5 py-8 sm:px-6">
        <ProfileSettingsForm profile={editableProfile} />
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
