import { redirect } from "next/navigation";
import { getCurrentSession } from "@/lib/auth/guards";
import { ProfileEditorClient } from "@/components/community/profile-editor-client";

export const dynamic = "force-dynamic";

export default async function PerfilPage() {
  const session = await getCurrentSession();
  if (!session) {
    redirect("/login?redirect=/perfil");
  }

  return (
    <ProfileEditorClient
      email={session.user.email}
      role={session.profile.role}
      initialDisplayName={session.profile.displayName}
      initialUsername={session.profile.username}
      initialBio={session.profile.bio}
    />
  );
}
