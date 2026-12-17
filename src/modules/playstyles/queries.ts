import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { playstyles } from "@/db/schema";

export type PlaystyleRow = typeof playstyles.$inferSelect;

export async function listPlaystyles(options?: {
  includeInactive?: boolean;
}): Promise<PlaystyleRow[]> {
  return db
    .select()
    .from(playstyles)
    .where(options?.includeInactive ? undefined : eq(playstyles.isActive, true))
    .orderBy(asc(playstyles.sortOrder), asc(playstyles.name));
}
