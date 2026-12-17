"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FolderKanban, Save, ShieldCheck, Star, User } from "lucide-react";
import { toast } from "sonner";
import { updateMyProfileAction } from "@/modules/community/actions";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge, Input, Textarea } from "@/components/ui/input";

interface ProfileEditorClientProps {
  email: string;
  role: "admin" | "member";
  initialDisplayName: string;
  initialUsername: string | null;
  initialBio: string | null;
}

export function ProfileEditorClient({
  email,
  role,
  initialDisplayName,
  initialUsername,
  initialBio,
}: ProfileEditorClientProps) {
  const router = useRouter();
  const [displayName, setDisplayName] = React.useState(initialDisplayName);
  const [username, setUsername] = React.useState(initialUsername || "");
  const [bio, setBio] = React.useState(initialBio || "");
  const [saving, setSaving] = React.useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await updateMyProfileAction({
        displayName: displayName.trim(),
        username: username.trim() || null,
        bio: bio.trim() || null,
      });

      if (!res.ok) {
        toast.error(res.error);
        return;
      }

      toast.success("Perfil atualizado com sucesso!");
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Meu Perfil</h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Personalize seu nome de exibição, @usuário e bio na plataforma.
          </p>
        </div>
        <Badge
          className={
            role === "admin"
              ? "border-[var(--accent-primary)]/40 bg-[var(--accent-primary)]/15 text-[var(--accent-primary)] font-semibold"
              : ""
          }
        >
          {role === "admin" ? (
            <span className="inline-flex items-center gap-1">
              <ShieldCheck className="h-3.5 w-3.5" /> Administrador
            </span>
          ) : (
            <span className="inline-flex items-center gap-1">
              <User className="h-3.5 w-3.5" /> Membro
            </span>
          )}
        </Badge>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Dados da Conta</CardTitle>
          <CardDescription>E-mail vinculado: {email}</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[var(--text-secondary)]">
                  Nome de Exibição *
                </label>
                <Input
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[var(--text-secondary)]">
                  @usuário (opcional)
                </label>
                <Input
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="ex: felps_clubs"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[var(--text-secondary)]">
                Bio / Posição preferida no Clubs
              </label>
              <Textarea
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Ex.: Jogo de MEI/ATA em campeonatos 11v11..."
                className="min-h-24"
              />
            </div>

            <Button type="submit" disabled={saving}>
              <Save className="h-4 w-4" />
              {saving ? "Salvando..." : "Salvar Perfil"}
            </Button>
          </form>
        </CardContent>
      </Card>

      <div className="grid gap-3 sm:grid-cols-2">
        <Link
          href="/favoritos"
          className="flex items-center gap-3 rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] p-4 hover:border-[var(--accent-primary)]/50"
        >
          <Star className="h-5 w-5 text-[var(--accent-primary)]" />
          <div>
            <p className="text-sm font-semibold">Meus Favoritos</p>
            <p className="text-xs text-[var(--text-secondary)]">
              Acesse builds, publicações e táticas salvas.
            </p>
          </div>
        </Link>
        <Link
          href="/colecoes"
          className="flex items-center gap-3 rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] p-4 hover:border-[var(--accent-primary)]/50"
        >
          <FolderKanban className="h-5 w-5 text-[var(--accent-primary)]" />
          <div>
            <p className="text-sm font-semibold">Minhas Coleções</p>
            <p className="text-xs text-[var(--text-secondary)]">
              Organize suas listas personalizadas.
            </p>
          </div>
        </Link>
      </div>
    </div>
  );
}
