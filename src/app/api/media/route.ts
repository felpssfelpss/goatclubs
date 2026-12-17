import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/guards";
import { listMediaLibrary } from "@/modules/media/queries";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    await requireAdmin();
  } catch {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q") || undefined;
  const folderId = searchParams.get("folderId") || undefined;
  const visibility = (searchParams.get("visibility") || "all") as
    | "public"
    | "private"
    | "all";
  const unusedOnly = searchParams.get("unusedOnly") === "true";

  const data = await listMediaLibrary({ q, folderId, visibility, unusedOnly });
  return NextResponse.json(data);
}
