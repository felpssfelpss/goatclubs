import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { media } from "@/db/schema";
import { getCurrentSession } from "@/lib/auth/guards";
import { getStorageProvider } from "@/lib/storage";

export const dynamic = "force-dynamic";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const { searchParams } = new URL(request.url);
  const variant = searchParams.get("variant");
  const download = searchParams.get("download") === "1";

  const [item] = await db.select().from(media).where(eq(media.id, id)).limit(1);

  if (!item) {
    return NextResponse.json({ error: "Imagem não encontrada." }, { status: 404 });
  }

  if (item.visibility === "private") {
    const session = await getCurrentSession();
    if (!session || session.profile.role !== "admin") {
      return NextResponse.json({ error: "Acesso negado." }, { status: 403 });
    }
  }

  const targetUrl =
    variant === "thumb" && item.thumbnailUrl ? item.thumbnailUrl : item.publicUrl;

  try {
    const storage = getStorageProvider();
    const file = await storage.getStream(targetUrl);

    if (!file) {
      return NextResponse.json(
        { error: "Arquivo não encontrado no storage." },
        { status: 404 },
      );
    }

    const headers = new Headers();
    headers.set(
      "Content-Type",
      variant === "thumb" && item.thumbnailUrl
        ? "image/webp"
        : file.contentType || item.mimeType,
    );
    headers.set(
      "Cache-Control",
      item.visibility === "private"
        ? "private, no-store"
        : "public, max-age=31536000, immutable",
    );
    if (download) {
      headers.set(
        "Content-Disposition",
        `attachment; filename="${item.originalFilename.replace(/"/g, "")}"`,
      );
    }

    return new NextResponse(file.stream, {
      status: 200,
      headers,
    });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Não foi possível obter o arquivo no storage.",
      },
      { status: 502 },
    );
  }
}
