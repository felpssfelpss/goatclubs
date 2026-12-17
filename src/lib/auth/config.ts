function cleanEnvValue(value: string | undefined): string | null {
  if (!value) return null;
  const cleaned = value.trim().replace(/^['"]+|['"]+$/g, "").trim();
  return cleaned.length > 0 ? cleaned : null;
}

export function normalizeOriginUrl(raw: string | undefined): string | null {
  const cleaned = cleanEnvValue(raw);
  if (!cleaned) return null;

  const withProtocol = /^https?:\/\//i.test(cleaned)
    ? cleaned
    : `https://${cleaned}`;

  try {
    const parsed = new URL(withProtocol);
    return parsed.origin;
  } catch {
    return null;
  }
}

export function resolveAuthBaseUrl(
  env: Record<string, string | undefined> = process.env,
): string {
  return (
    normalizeOriginUrl(env.BETTER_AUTH_URL) ||
    normalizeOriginUrl(env.NEXT_PUBLIC_APP_URL) ||
    normalizeOriginUrl(env.VERCEL_PROJECT_PRODUCTION_URL) ||
    normalizeOriginUrl(env.VERCEL_URL) ||
    "http://localhost:3000"
  );
}

export function resolveTrustedOrigins(
  env: Record<string, string | undefined> = process.env,
): string[] {
  const candidates = [
    normalizeOriginUrl(env.BETTER_AUTH_URL),
    normalizeOriginUrl(env.NEXT_PUBLIC_APP_URL),
    normalizeOriginUrl(env.VERCEL_PROJECT_PRODUCTION_URL),
    normalizeOriginUrl(env.VERCEL_BRANCH_URL),
    normalizeOriginUrl(env.VERCEL_URL),
    "http://localhost:3000",
    "http://127.0.0.1:3000",
  ].filter((v): v is string => Boolean(v));

  return [...new Set(candidates)];
}

export function resolveAuthSecret(
  env: Record<string, string | undefined> = process.env,
): string | undefined {
  return cleanEnvValue(env.BETTER_AUTH_SECRET) ?? undefined;
}
