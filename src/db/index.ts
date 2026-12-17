import { neon } from "@neondatabase/serverless";
import { drizzle, type NeonHttpDatabase } from "drizzle-orm/neon-http";
import * as schema from "./schema";

export type Database = NeonHttpDatabase<typeof schema>;

let cachedDb: Database | null = null;

function createDb(): Database {
  if (cachedDb) return cachedDb;

  const rawUrl = process.env.DATABASE_URL;
  const url = rawUrl?.trim().replace(/^['"]+|['"]+$/g, "").trim();
  if (!url) {
    throw new Error(
      "DATABASE_URL não configurada. Verifique seu arquivo .env.local ou as variáveis da Vercel.",
    );
  }

  const sql = neon(url);
  cachedDb = drizzle(sql, { schema });
  return cachedDb;
}

export const db: Database = new Proxy({} as Database, {
  get(_target, prop, receiver) {
    const instance = createDb();
    const value = Reflect.get(instance, prop, receiver);
    return typeof value === "function" ? value.bind(instance) : value;
  },
});
