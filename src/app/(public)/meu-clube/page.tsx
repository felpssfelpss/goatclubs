import { getCurrentSession } from "@/lib/auth/guards";
import { getClubDashboardData } from "@/modules/club/queries";
import { MyClubClient } from "@/components/club/my-club-client";

export const dynamic = "force-dynamic";

export default async function MeuClubePage() {
  const session = await getCurrentSession();
  const isAdmin = session?.profile.role === "admin";
  const data = await getClubDashboardData({ isAdmin });

  return (
    <MyClubClient
      isAdmin={isAdmin}
      isHiddenPrivate={data.isHiddenPrivate}
      initialClub={data.club}
      initialCrestUrl={data.crestUrl}
      initialPlayers={data.players}
      initialLinkedTactics={data.linkedTactics}
      availableBuilds={data.availableBuilds}
      availableTactics={data.availableTactics}
    />
  );
}
