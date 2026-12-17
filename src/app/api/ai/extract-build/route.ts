import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { media } from "@/db/schema";
import { requireAdmin } from "@/lib/auth/guards";
import { getStorageProvider } from "@/lib/storage";
import { validateImageBuffer } from "@/lib/validation/media";
import {
  extractBuildFromImageBuffer,
  getConfiguredAiProvider,
} from "@/modules/ai/build-extractor";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    await requireAdmin();
  } catch {
    return NextResponse.json(
      { error: "Acesso negado: apenas administradores podem usar a leitura assistida de prints." },
      { status: 403 },
    );
  }

  if (!getConfiguredAiProvider()) {
    return NextResponse.json(
      {
        error:
          "Leitura de prints com IA ainda não configurada. Adicione GEMINI_API_KEY ou OPENAI_API_KEY no arquivo .env.local (ou nas variáveis da Vercel) e reinicie o servidor.",
      },
      { status: 503 },
    );
  }

  try {
    const contentType = request.headers.get("content-type") || "";
    let buffer: Buffer;
    let mimeType: string;

    if (contentType.includes("application/json")) {
      const body = (await request.json()) as { mediaId?: string };
      if (!body.mediaId) {
        return NextResponse.json(
          { error: "Informe uma imagem ou mediaId válido." },
          { status: 400 },
        );
      }

      const [mediaRow] = await db
        .select()
        .from(media)
        .where(eq(media.id, body.mediaId))
        .limit(1);

      if (!mediaRow) {
        return NextResponse.json(
          { error: "Print não encontrado na Biblioteca de Mídia." },
          { status: 404 },
        );
      }

      const storage = getStorageProvider();
      const downloaded = await storage.getStream(mediaRow.publicUrl);
      if (!downloaded) {
        return NextResponse.json(
          { error: "Não foi possível carregar os bytes do print no storage." },
          { status: 502 },
        );
      }

      const chunks: Uint8Array[] = [];
      const reader = downloaded.stream.getReader();
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value) chunks.push(value);
      }
      buffer = Buffer.concat(chunks);
      mimeType = mediaRow.mimeType;
    } else {
      const formData = await request.formData();
      const file = formData.get("file");
      if (!(file instanceof File)) {
        return NextResponse.json(
          { error: "Envie um arquivo de imagem (PNG, JPG ou WebP)." },
          { status: 400 },
        );
      }

      buffer = Buffer.from(await file.arrayBuffer());
      const validation = validateImageBuffer({
        buffer,
        maxUploadMb: 15,
      });
      if (!validation.ok) {
        return NextResponse.json({ error: validation.error }, { status: 400 });
      }

      mimeType = validation.mimeType;
    }

    const result = await extractBuildFromImageBuffer({ buffer, mimeType });
    return NextResponse.json({
      ok: true,
      provider: result.provider,
      model: result.model,
      draft: result.draft,
    });
  } catch (error) {
    console.error("[POST /api/ai/extract-build]", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Erro ao processar print com IA.",
      },
      { status: 500 },
    );
  }
}
