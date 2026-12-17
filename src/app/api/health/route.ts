import { NextResponse } from "next/server";
import { sql } from "drizzle-orm";
import { db } from "@/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const startedAt = Date.now();

  try {
    const result = await db.execute(sql`
      SELECT
        NOW() AS server_time,
        current_database() AS database_name,
        (
          SELECT count(*)::int
          FROM information_schema.tables
          WHERE table_schema = 'public'
        ) AS public_tables
    `);

    const row = result.rows[0] as
      | { server_time?: string; database_name?: string; public_tables?: number }
      | undefined;

    return NextResponse.json({
      status: "ok",
      database: "neon-postgres",
      branch: process.env.NEON_BRANCH || "default",
      latencyMs: Date.now() - startedAt,
      databaseName: row?.database_name ?? null,
      publicTables: row?.public_tables ?? 0,
      serverTime: row?.server_time ?? null,
      storageProvider: process.env.STORAGE_PROVIDER || "vercel-blob",
      storageConfigured: Boolean(process.env.BLOB_READ_WRITE_TOKEN),
    });
  } catch (error) {
    return NextResponse.json(
      {
        status: "error",
        database: "neon-postgres",
        latencyMs: Date.now() - startedAt,
        message:
          error instanceof Error ? error.message : "Falha ao conectar no Neon.",
      },
      { status: 503 },
    );
  }
}
