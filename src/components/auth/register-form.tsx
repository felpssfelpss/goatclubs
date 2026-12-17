"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Lock, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { authClient } from "@/lib/auth/auth-client";
import { registerMemberAction } from "@/modules/community/actions";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { SiteBrandLogo } from "@/components/shared/site-brand-logo";

export function RegisterForm({
  siteName,
  logoMediaId,
}: {
  siteName: string;
  logoMediaId?: string | null;
}) {
  const router = useRouter();
  const [displayName, setDisplayName] = React.useState("");
  const [username, setUsername] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [loading, setLoading] = React.useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await registerMemberAction({
        displayName: displayName.trim(),
        username: username.trim() || null,
        email: email.trim().toLowerCase(),
        password,
      });

      if (!res.ok) {
        toast.error(res.error);
        return;
      }

      const signIn = await authClient.signIn.email({
        email: email.trim().toLowerCase(),
        password,
      });

      if (signIn.error) {
        toast.success("Conta criada! Faça login para continuar.");
        router.push("/login");
        return;
      }

      toast.success("Bem-vindo! Sua conta foi criada com sucesso.");
      router.push("/perfil");
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[var(--bg-primary)] px-4 py-12">
      <div className="w-full max-w-md space-y-6">
        <div className="flex flex-col items-center gap-2 text-center">
          <SiteBrandLogo
            siteName={siteName}
            logoMediaId={logoMediaId}
            size="lg"
          />
          <h1 className="text-2xl font-bold tracking-tight">{siteName}</h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Crie sua conta de membro para favoritar, criar coleções, curtir e comentar.
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <UserPlus className="h-5 w-5 text-[var(--accent-primary)]" />
              Criar Conta
            </CardTitle>
            <CardDescription>
              Cadastro rápido e gratuito integrado ao Neon PostgreSQL.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[var(--text-secondary)]">
                  Nome de Exibição *
                </label>
                <Input
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Ex.: Felps"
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

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[var(--text-secondary)]">
                  E-mail *
                </label>
                <Input
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="voce@email.com"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[var(--text-secondary)]">
                  Senha (mínimo 8 caracteres) *
                </label>
                <Input
                  type="password"
                  autoComplete="new-password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                />
              </div>

              <Button type="submit" className="w-full" disabled={loading}>
                <Lock className="h-4 w-4" />
                {loading ? "Criando conta..." : "Criar Conta"}
              </Button>
            </form>

            <div className="mt-4 border-t border-[var(--border-default)] pt-4 text-center text-xs text-[var(--text-secondary)]">
              Já possui uma conta?{" "}
              <Link
                href="/login"
                className="font-semibold text-[var(--accent-primary)] hover:underline"
              >
                Entrar
              </Link>
            </div>
          </CardContent>
        </Card>

        <div className="text-center">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <ArrowLeft className="h-4 w-4" />
            Voltar para a página inicial
          </Link>
        </div>
      </div>
    </div>
  );
}
