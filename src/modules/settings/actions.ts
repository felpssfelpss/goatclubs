"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { siteSettings } from "@/db/schema";
import { requireAdmin } from "@/lib/auth/guards";
import { getSiteSettings } from "./queries";
import { updateSiteSettingsSchema } from "./schema";

export interface SettingsActionState {
  status: "idle" | "success" | "error";
  message?: string;
}

export async function updateSiteSettingsAction(
  _prevState: SettingsActionState,
  formData: FormData,
): Promise<SettingsActionState> {
  try {
    await requireAdmin();

    const parsed = updateSiteSettingsSchema.safeParse({
      siteName: formData.get("siteName"),
      siteTagline: formData.get("siteTagline"),
      logoMediaId: formData.get("logoMediaId"),
      homeTitle: formData.get("homeTitle"),
      homeDescription: formData.get("homeDescription"),
      footerText: formData.get("footerText"),
      maxUploadSizeMb: formData.get("maxUploadSizeMb"),
      darkAccent: formData.get("darkAccent"),
      lightAccent: formData.get("lightAccent"),
      allowPublicRegistration: formData.get("allowPublicRegistration") === "on",
      allowComments: formData.get("allowComments") === "on",
    });

    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      return {
        status: "error",
        message: firstIssue?.message || "Dados inválidos.",
      };
    }

    const current = await getSiteSettings();
    const updatedColors = {
      dark: {
        ...current.themeColorsJson.dark,
        accent: parsed.data.darkAccent,
      },
      light: {
        ...current.themeColorsJson.light,
        accent: parsed.data.lightAccent,
      },
    };

    const updatedSectionVisibility = {
      ...current.sectionVisibilityJson,
      allowPublicRegistration: parsed.data.allowPublicRegistration,
      allowComments: parsed.data.allowComments,
    };

    await db
      .insert(siteSettings)
      .values({
        id: 1,
        siteName: parsed.data.siteName,
        siteTagline: parsed.data.siteTagline,
        logoMediaId: parsed.data.logoMediaId,
        homeTitle: parsed.data.homeTitle,
        homeDescription: parsed.data.homeDescription,
        footerText: parsed.data.footerText,
        maxUploadSizeMb: parsed.data.maxUploadSizeMb,
        themeColorsJson: updatedColors,
        masteriesPageHeaderJson: current.masteriesPageHeaderJson,
        playstylesPageHeaderJson: current.playstylesPageHeaderJson,
        sectionVisibilityJson: updatedSectionVisibility,
      })
      .onConflictDoUpdate({
        target: siteSettings.id,
        set: {
          siteName: parsed.data.siteName,
          siteTagline: parsed.data.siteTagline,
          logoMediaId: parsed.data.logoMediaId,
          homeTitle: parsed.data.homeTitle,
          homeDescription: parsed.data.homeDescription,
          footerText: parsed.data.footerText,
          maxUploadSizeMb: parsed.data.maxUploadSizeMb,
          themeColorsJson: updatedColors,
          sectionVisibilityJson: updatedSectionVisibility,
        },
      });

    revalidatePath("/", "layout");
    revalidatePath("/admin", "layout");
    revalidatePath("/login");
    revalidatePath("/cadastro");
    revalidatePath("/admin/configuracoes");

    return {
      status: "success",
      message: "Configurações salvas no Neon com sucesso.",
    };
  } catch (error) {
    return {
      status: "error",
      message:
        error instanceof Error
          ? error.message
          : "Erro ao salvar configurações.",
    };
  }
}

export async function resetDefaultColorsAction(): Promise<SettingsActionState> {
  try {
    await requireAdmin();
    const current = await getSiteSettings();

    await db
      .update(siteSettings)
      .set({
        themeColorsJson: {
          ...current.themeColorsJson,
          dark: {
            ...current.themeColorsJson.dark,
            accent: "#C4F82A",
          },
          light: {
            ...current.themeColorsJson.light,
            accent: "#65A30D",
          },
        },
      })
      .where(eq(siteSettings.id, 1));

    revalidatePath("/", "layout");
    revalidatePath("/admin/configuracoes");

    return {
      status: "success",
      message: "Paleta padrão CLUBS LAB restaurada.",
    };
  } catch (error) {
    return {
      status: "error",
      message:
        error instanceof Error ? error.message : "Erro ao restaurar paleta.",
    };
  }
}
