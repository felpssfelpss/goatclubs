import fs from "node:fs";
import path from "node:path";
import dotenv from "dotenv";
import { Client } from "pg";

dotenv.config({ path: path.resolve(process.cwd(), ".env.local") });
dotenv.config();

async function runMigrations() {
  const connectionString =
    process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;

  if (!connectionString) {
    throw new Error(
      "DATABASE_URL_UNPOOLED (ou DATABASE_URL) não encontrada no ambiente.",
    );
  }

  const migrationsDir = path.resolve(process.cwd(), "db/migrations");
  const files = fs
    .readdirSync(migrationsDir)
    .filter((f) => f.endsWith(".sql"))
    .sort();

  const client = new Client({ connectionString });
  await client.connect();

  try {
    await client.query(`
      CREATE TABLE IF NOT EXISTS _clubs_lab_migrations (
        filename TEXT PRIMARY KEY,
        applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    const appliedResult = await client.query<{ filename: string }>(
      "SELECT filename FROM _clubs_lab_migrations",
    );
    const applied = new Set(appliedResult.rows.map((row) => row.filename));

    for (const file of files) {
      if (applied.has(file)) {
        console.log(`⏭️  Migration já aplicada: ${file}`);
        continue;
      }

      const sql = fs.readFileSync(path.join(migrationsDir, file), "utf8");
      console.log(`🚀 Aplicando migration: ${file}...`);
      await client.query(sql);
      await client.query(
        "INSERT INTO _clubs_lab_migrations (filename) VALUES ($1) ON CONFLICT DO NOTHING",
        [file],
      );
      console.log(`✅ Migration aplicada com sucesso: ${file}`);
    }
  } finally {
    await client.end();
  }
}

runMigrations().catch((error) => {
  console.error("❌ Erro ao executar migrations:", error);
  process.exit(1);
});
