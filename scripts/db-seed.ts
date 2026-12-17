import fs from "node:fs";
import path from "node:path";
import dotenv from "dotenv";
import { Client } from "pg";

dotenv.config({ path: path.resolve(process.cwd(), ".env.local") });
dotenv.config();

async function runSeed() {
  const connectionString =
    process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;

  if (!connectionString) {
    throw new Error(
      "DATABASE_URL_UNPOOLED (ou DATABASE_URL) não encontrada no ambiente.",
    );
  }

  const seedsDir = path.resolve(process.cwd(), "db/seeds");
  const files = fs
    .readdirSync(seedsDir)
    .filter((f) => f.endsWith(".sql"))
    .sort();

  const client = new Client({ connectionString });
  await client.connect();

  try {
    for (const file of files) {
      const sql = fs.readFileSync(path.join(seedsDir, file), "utf8");
      console.log(`🌱 Aplicando seed opcional: ${file}...`);
      await client.query(sql);
      console.log(`✅ Seed aplicado: ${file}`);
    }
  } finally {
    await client.end();
  }
}

runSeed().catch((error) => {
  console.error("❌ Erro ao executar seed:", error);
  process.exit(1);
});
