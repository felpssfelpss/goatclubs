"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Lock, ShieldCheck, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { authClient } from "@/lib/auth/auth-client";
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

export function LoginForm({
  siteName,
  logoMediaId,
  allowPublicRegistration,
}: {
  siteName: string;
  logoMediaId?: string | null;
  allowPublicRegistration: boolean;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTarget = searchParams.get("redirect") || "/";

  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [loading, setLoading] = React.useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);

    try {
      const result = await authClient.signIn.email({
        email: email.trim().toLowerCase(),
        password,
      });

      if (result.error) {
        toast.error(result.error.message || "Credenciais inválidas.");
        return;
      }

      toast.success("Login realizado com sucesso.");
      router.push(redirectTarget.startsWith("/") ? redirectTarget : "/");
      router.refresh();
    } catch (error) {
      console.error("[LoginForm]", error);
      toast.error(
        error instanceof Error && error.message
          ? `Não foi possível autenticar: ${error.message}`
          : "Não foi possível autenticar. Tente novamente.",
      );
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
            Acesso protegido por sessão no Neon PostgreSQL
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-[var(--accent-primary)]" />
              Entrar na Plataforma
            </CardTitle>
            <CardDescription>
              Use seu e-mail e senha para acessar sua conta ou o painel administrativo.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="email"
                  className="text-xs font-medium text-[var(--text-secondary)]"
                >
                  E-mail
                </label>
                <Input
                  id="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="voce@seudominio.com"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="password"
                  className="text-xs font-medium text-[var(--text-secondary)]"
                >
                  Senha
                </label>
                <Input
                  id="password"
                  type="password"
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                />
              </div>

              <Button type="submit" className="w-full" disabled={loading}>
                <Lock className="h-4 w-4" />
                {loading ? "Entrando..." : "Entrar"}
              </Button>
            </form>

            {allowPublicRegistration ? (
              <div className="mt-4 border-t border-[var(--border-default)] pt-4 text-center text-xs text-[var(--text-secondary)]">
                Ainda não tem conta?{" "}
                <Link
                  href="/cadastro"
                  className="inline-flex items-center gap-1 font-semibold text-[var(--accent-primary)] hover:underline"
                >
                  <UserPlus className="h-3.5 w-3.5" />
                  Criar conta gratuita
                </Link>
              </div>
            ) : null}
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
