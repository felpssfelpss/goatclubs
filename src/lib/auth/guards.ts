import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { auth } from "./auth";
import { db } from "@/db";
import { profiles, type Profile } from "@/db/schema";

export interface AuthenticatedContext {
  user: {
    id: string;
    name: string;
    email: string;
  };
  profile: Profile;
}

export async function getCurrentSession(): Promise<AuthenticatedContext | null> {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session?.user) {
    return null;
  }

  const [profile] = await db
    .select()
    .from(profiles)
    .where(eq(profiles.userId, session.user.id))
    .limit(1);

  if (!profile) {
    return null;
  }

  return {
    user: {
      id: session.user.id,
      name: session.user.name,
      email: session.user.email,
    },
    profile,
  };
}

export async function requireAdmin(options?: {
  redirectOnFail?: boolean;
}): Promise<AuthenticatedContext> {
  const ctx = await getCurrentSession();

  if (!ctx || ctx.profile.role !== "admin") {
    if (options?.redirectOnFail) {
      redirect("/login");
    }
    throw new Error("Acesso negado: permissão de administrador obrigatória.");
  }

  return ctx;
}

export { canViewContent } from "./visibility";
