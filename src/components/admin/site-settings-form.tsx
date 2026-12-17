"use client";

import * as React from "react";
import { ImagePlus, RotateCcw, Save, Trash2 } from "lucide-react";
import { toast } from "sonner";
import type { SiteSettings } from "@/db/schema";
import {
  resetDefaultColorsAction,
  updateSiteSettingsAction,
  type SettingsActionState,
} from "@/modules/settings/actions";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input, Textarea } from "@/components/ui/input";
import { MediaPickerModal } from "@/components/media/media-picker-modal";
import { SiteBrandLogo } from "@/components/shared/site-brand-logo";

const INITIAL_STATE: SettingsActionState = { status: "idle" };

export function SiteSettingsForm({ settings }: { settings: SiteSettings }) {
  const [state, formAction, pending] = React.useActionState(
    updateSiteSettingsAction,
    INITIAL_STATE,
  );
  const [resetting, startReset] = React.useTransition();
  const [logoMediaId, setLogoMediaId] = React.useState<string | null>(
    settings.logoMediaId ?? null,
  );
  const [logoPickerOpen, setLogoPickerOpen] = React.useState(false);

  React.useEffect(() => {
    if (state.status === "success" && state.message) {
      toast.success(state.message);
    } else if (state.status === "error" && state.message) {
      toast.error(state.message);
    }
  }, [state]);

  function handleResetColors() {
    startReset(async () => {
      const res = await resetDefaultColorsAction();
      if (res.status === "success") {
        toast.success(res.message || "Paleta restaurada.");
      } else {
        toast.error(res.message || "Erro ao restaurar paleta.");
      }
    });
  }

  return (
    <form action={formAction} className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Identidade e Textos da Página Inicial</CardTitle>
          <CardDescription>
            Altere o nome, subtítulo, textos principais e rodapé sem editar o código-fonte.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2 sm:col-span-2">
            <label className="text-xs font-medium text-[var(--text-secondary)]">
              Logo do Site (exibida no canto superior esquerdo e nas telas de acesso)
            </label>
            <input
              type="hidden"
              name="logoMediaId"
              value={logoMediaId ?? ""}
            />
            <div className="flex flex-wrap items-center gap-4 rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)] p-3">
              <SiteBrandLogo
                siteName={settings.siteName}
                logoMediaId={logoMediaId}
                size="lg"
              />
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={() => setLogoPickerOpen(true)}
                >
                  <ImagePlus className="h-3.5 w-3.5" />
                  {logoMediaId ? "Trocar Logo" : "Escolher / Enviar Logo"}
                </Button>
                {logoMediaId ? (
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    className="text-[#EF4444]"
                    onClick={() => setLogoMediaId(null)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Remover Logo
                  </Button>
                ) : null}
              </div>
              <p className="w-full text-[11px] text-[var(--text-secondary)]">
                Recomendado: PNG ou WebP com fundo transparente (a proporção original é preservada). Clique em <strong>Salvar Configurações</strong> abaixo para aplicar.
              </p>
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="siteName"
              className="text-xs font-medium text-[var(--text-secondary)]"
            >
              Nome da Plataforma
            </label>
            <Input
              id="siteName"
              name="siteName"
              required
              defaultValue={settings.siteName}
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="siteTagline"
              className="text-xs font-medium text-[var(--text-secondary)]"
            >
              Subtítulo / Tagline
            </label>
            <Input
              id="siteTagline"
              name="siteTagline"
              defaultValue={settings.siteTagline}
            />
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <label
              htmlFor="homeTitle"
              className="text-xs font-medium text-[var(--text-secondary)]"
            >
              Título da Página Inicial
            </label>
            <Input
              id="homeTitle"
              name="homeTitle"
              required
              defaultValue={settings.homeTitle}
            />
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <label
              htmlFor="homeDescription"
              className="text-xs font-medium text-[var(--text-secondary)]"
            >
              Descrição Geral da Página Inicial
            </label>
            <Textarea
              id="homeDescription"
              name="homeDescription"
              defaultValue={settings.homeDescription}
            />
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <label
              htmlFor="footerText"
              className="text-xs font-medium text-[var(--text-secondary)]"
            >
              Texto do Rodapé
            </label>
            <Input
              id="footerText"
              name="footerText"
              defaultValue={settings.footerText}
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Cores de Destaque e Uploads</CardTitle>
          <CardDescription>
            Personalize a cor de destaque nos modos Dark/Light e o limite de upload para prints no Vercel Blob.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-3">
          <div className="space-y-1.5">
            <label
              htmlFor="darkAccent"
              className="text-xs font-medium text-[var(--text-secondary)]"
            >
              Cor de Destaque (Dark Mode)
            </label>
            <Input
              id="darkAccent"
              name="darkAccent"
              defaultValue={settings.themeColorsJson?.dark?.accent || "#C4F82A"}
              placeholder="#C4F82A"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="lightAccent"
              className="text-xs font-medium text-[var(--text-secondary)]"
            >
              Cor de Destaque (Light Mode)
            </label>
            <Input
              id="lightAccent"
              name="lightAccent"
              defaultValue={settings.themeColorsJson?.light?.accent || "#65A30D"}
              placeholder="#65A30D"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="maxUploadSizeMb"
              className="text-xs font-medium text-[var(--text-secondary)]"
            >
              Limite de Upload por Print (MB)
            </label>
            <Input
              id="maxUploadSizeMb"
              name="maxUploadSizeMb"
              type="number"
              min={1}
              max={100}
              defaultValue={settings.maxUploadSizeMb}
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Comunidade e Cadastro de Membros</CardTitle>
          <CardDescription>
            Controle se visitantes podem criar contas próprias (papel Membro) e comentar nas publicações, builds e táticas.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <label className="flex items-start gap-3 rounded-lg border border-[var(--border-default)] bg-[var(--bg-secondary)] p-3 cursor-pointer">
            <input
              type="checkbox"
              name="allowPublicRegistration"
              defaultChecked={Boolean(
                settings.sectionVisibilityJson?.allowPublicRegistration,
              )}
              className="mt-0.5 h-4 w-4 accent-[var(--accent-primary)]"
            />
            <div>
              <p className="font-medium">
                Permitir cadastro público de membros (/cadastro)
              </p>
              <p className="text-xs text-[var(--text-secondary)]">
                Novas contas são criadas exclusivamente com papel &ldquo;Membro&rdquo; (podem favoritar, criar coleções, curtir e comentar, sem acesso ao /admin).
              </p>
            </div>
          </label>

          <label className="flex items-start gap-3 rounded-lg border border-[var(--border-default)] bg-[var(--bg-secondary)] p-3 cursor-pointer">
            <input
              type="checkbox"
              name="allowComments"
              defaultChecked={
                settings.sectionVisibilityJson?.allowComments !== false
              }
              className="mt-0.5 h-4 w-4 accent-[var(--accent-primary)]"
            />
            <div>
              <p className="font-medium">
                Permitir comentários em publicações, builds e táticas
              </p>
              <p className="text-xs text-[var(--text-secondary)]">
                Administradores sempre podem moderar (ocultar ou excluir) qualquer comentário.
              </p>
            </div>
          </label>
        </CardContent>
      </Card>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button
          type="button"
          variant="secondary"
          onClick={handleResetColors}
          disabled={resetting || pending}
        >
          <RotateCcw className="h-4 w-4" />
          Restaurar Cores Padrão
        </Button>

        <Button type="submit" disabled={pending}>
          <Save className="h-4 w-4" />
          {pending ? "Salvando..." : "Salvar Configurações"}
        </Button>
      </div>

      <MediaPickerModal
        open={logoPickerOpen}
        title="Escolher ou enviar imagem de Logo do Site"
        onClose={() => setLogoPickerOpen(false)}
        onSelect={(item) => {
          setLogoMediaId(item.id);
          setLogoPickerOpen(false);
        }}
      />
    </form>
  );
}
