import path from "node:path";
import dotenv from "dotenv";
import { eq } from "drizzle-orm";

dotenv.config({ path: path.resolve(process.cwd(), ".env.local") });
dotenv.config();

async function bootstrapAdmin() {
  const email = process.env.ADMIN_BOOTSTRAP_EMAIL?.trim().toLowerCase();
  const name = process.env.ADMIN_BOOTSTRAP_NAME?.trim() || "Administrador";
  const password = process.env.ADMIN_BOOTSTRAP_PASSWORD;

  if (!email || !password) {
    console.error(
      "❌ Defina ADMIN_BOOTSTRAP_EMAIL e ADMIN_BOOTSTRAP_PASSWORD no .env.local antes de executar este script.",
    );
    process.exit(1);
  }

  if (password.length < 8) {
    console.error("❌ ADMIN_BOOTSTRAP_PASSWORD deve ter pelo menos 8 caracteres.");
    process.exit(1);
  }

  const { db } = await import("../src/db");
  const { profiles, users, accounts, sessions, verifications } = await import(
    "../src/db/schema"
  );
  const { betterAuth } = await import("better-auth");
  const { drizzleAdapter } = await import("better-auth/adapters/drizzle");

  // Instância local com signUp habilitado apenas durante o bootstrap CLI
  const bootstrapAuth = betterAuth({
    database: drizzleAdapter(db, {
      provider: "pg",
      schema: {
        user: users,
        session: sessions,
        account: accounts,
        verification: verifications,
      },
    }),
    secret: process.env.BETTER_AUTH_SECRET,
    baseURL:
      process.env.BETTER_AUTH_URL ||
      process.env.NEXT_PUBLIC_APP_URL ||
      "http://localhost:3000",
    emailAndPassword: {
      enabled: true,
      disableSignUp: false,
    },
  });

  const existingUsers = await db
    .select()
    .from(users)
    .where(eq(users.email, email))
    .limit(1);

  let userId: string;

  if (existingUsers.length > 0) {
    userId = existingUsers[0].id;
    console.log(`ℹ️  Usuário já existe para ${email}. Garantindo perfil admin...`);
  } else {
    const created = await bootstrapAuth.api.signUpEmail({
      body: {
        email,
        password,
        name,
      },
    });
    if (!created?.user?.id) {
      throw new Error("Falha ao criar usuário administrador.");
    }
    userId = created.user.id;
    console.log(`✅ Usuário criado com sucesso: ${email}`);
  }

  await db
    .insert(profiles)
    .values({
      userId,
      displayName: name,
      role: "admin",
    })
    .onConflictDoUpdate({
      target: profiles.userId,
      set: {
        displayName: name,
        role: "admin",
      },
    });

  console.log(`🛡️  Perfil administrador ativo para ${email}.`);
}

bootstrapAdmin().catch((error) => {
  console.error("❌ Erro no bootstrap de administrador:", error);
  process.exit(1);
});
