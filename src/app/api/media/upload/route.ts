import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import sharp from "sharp";
import { db } from "@/db";
import { media } from "@/db/schema";
import { requireAdmin } from "@/lib/auth/guards";
import { getStorageProvider } from "@/lib/storage";
import { validateImageBuffer } from "@/lib/validation/media";
import { getSiteSettings } from "@/modules/settings/queries";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  let admin;
  try {
    admin = await requireAdmin();
  } catch {
    return NextResponse.json(
      { error: "Acesso negado. Faça login como administrador." },
      { status: 401 },
    );
  }

  try {
    const formData = await request.formData();
    const rawFiles = formData.getAll("files");
    const singleFile = formData.get("file");

    const files: File[] = [];
    for (const entry of rawFiles) {
      if (entry instanceof File) files.push(entry);
    }
    if (singleFile instanceof File) {
      files.push(singleFile);
    }

    if (files.length === 0) {
      return NextResponse.json(
        { error: "Nenhum arquivo enviado." },
        { status: 400 },
      );
    }

    const folderIdRaw = formData.get("folderId");
    const folderId =
      typeof folderIdRaw === "string" && folderIdRaw.trim().length > 0
        ? folderIdRaw.trim()
        : null;

    const visibilityRaw = formData.get("visibility");
    const visibility: "public" | "private" =
      visibilityRaw === "private" ? "private" : "public";

    const settings = await getSiteSettings();
    const maxUploadMb =
      settings.maxUploadSizeMb ||
      Number(process.env.DEFAULT_MAX_UPLOAD_MB || 15);

    const storage = getStorageProvider();
    const now = new Date();
    const yyyy = now.getUTCFullYear();
    const mm = String(now.getUTCMonth() + 1).padStart(2, "0");

    const uploadedItems = [];
    const errors: Array<{ filename: string; error: string }> = [];

    for (const file of files) {
      const arrayBuffer = await file.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);

      const validation = validateImageBuffer({ buffer, maxUploadMb });
      if (!validation.ok) {
        errors.push({ filename: file.name || "imagem", error: validation.error });
        continue;
      }

      const id = crypto.randomUUID();
      const originalKey = `originals/${yyyy}/${mm}/${id}.${validation.extension}`;

      // Extrai dimensões originais sem alterar o arquivo original
      let width: number | null = null;
      let height: number | null = null;
      try {
        const meta = await sharp(buffer).metadata();
        width = meta.width ?? null;
        height = meta.height ?? null;
      } catch {
        // Mantém dimensões nulas se metadado falhar
      }

      // 1. Upload do arquivo ORIGINAL intacto (preserva nitidez de prints EA FC)
      const originalUpload = await storage.upload({
        key: originalKey,
        body: buffer,
        contentType: validation.mimeType,
        visibility,
      });

      // 2. Gera miniatura otimizada .webp (máx 640px largura, respeitando proporção)
      let thumbnailKey: string | null = null;
      let thumbnailUrl: string | null = null;
      try {
        const thumbBuffer = await sharp(buffer, { pages: 1 })
          .rotate()
          .resize({ width: 640, withoutEnlargement: true })
          .webp({ quality: 82 })
          .toBuffer();

        const thumbPath = `thumbs/${yyyy}/${mm}/${id}-thumb.webp`;
        const thumbUpload = await storage.upload({
          key: thumbPath,
          body: thumbBuffer,
          contentType: "image/webp",
          visibility,
        });
        thumbnailKey = thumbUpload.key;
        thumbnailUrl = thumbUpload.url;
      } catch {
        thumbnailUrl = originalUpload.url;
      }

      const safeOriginalName =
        file.name && file.name.trim().length > 0
          ? file.name.trim()
          : `print-${id.slice(0, 8)}.${validation.extension}`;

      const displayName = safeOriginalName.replace(/\.[^.]+$/, "");

      const [created] = await db
        .insert(media)
        .values({
          folderId,
          storageProvider: originalUpload.provider,
          storageKey: originalUpload.key,
          thumbnailKey,
          publicUrl: originalUpload.url,
          thumbnailUrl,
          originalFilename: safeOriginalName,
          displayName,
          mimeType: validation.mimeType,
          sizeBytes: originalUpload.sizeBytes,
          width,
          height,
          altText: displayName,
          visibility,
          uploadedBy: admin.profile.id,
        })
        .returning();

      uploadedItems.push(created);
    }

    if (uploadedItems.length === 0 && errors.length > 0) {
      return NextResponse.json(
        { error: errors[0].error, errors },
        { status: 400 },
      );
    }

    return NextResponse.json(
      {
        items: uploadedItems,
        errors,
      },
      { status: 201 },
    );
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Erro interno ao enviar imagem.",
      },
      { status: 500 },
    );
  }
}
