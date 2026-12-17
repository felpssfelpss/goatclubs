"use client";

import * as React from "react";
import { ShieldCheck, User, Users } from "lucide-react";
import { toast } from "sonner";
import type { AdminUserRow } from "@/modules/community/queries";
import { updateUserRoleAction } from "@/modules/community/actions";
import { formatDatePtBr } from "@/lib/utils/format";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/input";
import { EmptyState } from "@/components/shared/empty-state";

export function AdminUsersTable({
  initialUsers,
  currentProfileId,
}: {
  initialUsers: AdminUserRow[];
  currentProfileId: string;
}) {
  const [users, setUsers] = React.useState(initialUsers);
  const [busyId, setBusyId] = React.useState<string | null>(null);

  async function handleRoleChange(
    user: AdminUserRow,
    nextRole: "admin" | "member",
  ) {
    setBusyId(user.profileId);
    try {
      const res = await updateUserRoleAction(user.profileId, nextRole);
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      setUsers((prev) =>
        prev.map((u) =>
          u.profileId === user.profileId ? { ...u, role: nextRole } : u,
        ),
      );
      toast.success(
        `Papel de "${user.displayName}" alterado para ${
          nextRole === "admin" ? "Administrador" : "Membro"
        }.`,
      );
    } finally {
      setBusyId(null);
    }
  }

  if (users.length === 0) {
    return (
      <EmptyState
        icon={Users}
        title="Nenhum usuário cadastrado"
        description="Quando novos membros se cadastrarem, eles aparecerão nesta lista."
      />
    );
  }

  return (
    <div className="divide-y divide-[var(--border-default)] rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)]">
      {users.map((u) => {
        const isSelf = u.profileId === currentProfileId;
        return (
          <div
            key={u.profileId}
            className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-semibold text-sm">{u.displayName}</p>
                {u.username ? (
                  <span className="text-xs text-[var(--text-secondary)]">
                    @{u.username}
                  </span>
                ) : null}
                <Badge
                  className={
                    u.role === "admin"
                      ? "border-[var(--accent-primary)]/40 bg-[var(--accent-primary)]/15 text-[var(--accent-primary)] font-semibold"
                      : ""
                  }
                >
                  {u.role === "admin" ? (
                    <span className="inline-flex items-center gap-1">
                      <ShieldCheck className="h-3 w-3" /> Admin
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1">
                      <User className="h-3 w-3" /> Membro
                    </span>
                  )}
                </Badge>
                {isSelf ? <Badge>Você</Badge> : null}
              </div>
              <p className="text-xs text-[var(--text-secondary)]">
                {u.email} · Cadastrado em {formatDatePtBr(u.createdAt)}
              </p>
              {u.bio ? (
                <p className="text-xs text-[var(--text-secondary)] italic">
                  {u.bio}
                </p>
              ) : null}
            </div>

            {!isSelf ? (
              <div className="flex items-center gap-2">
                {u.role === "member" ? (
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    disabled={busyId === u.profileId}
                    onClick={() => void handleRoleChange(u, "admin")}
                  >
                    Promover a Admin
                  </Button>
                ) : (
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    disabled={busyId === u.profileId}
                    onClick={() => void handleRoleChange(u, "member")}
                  >
                    Rebaixar para Membro
                  </Button>
                )}
              </div>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
