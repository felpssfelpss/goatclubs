import { describe, expect, it } from "vitest";
import {
  normalizeOriginUrl,
  resolveAuthBaseUrl,
  resolveTrustedOrigins,
} from "./config";

describe("auth URL & trustedOrigins resolution", () => {
  it("normaliza URLs com aspas acidentais, barra final ou sem protocolo", () => {
    expect(normalizeOriginUrl('"https://goatclubs.vercel.app/"')).toBe(
      "https://goatclubs.vercel.app",
    );
    expect(normalizeOriginUrl("goatclubs.vercel.app")).toBe(
      "https://goatclubs.vercel.app",
    );
    expect(normalizeOriginUrl("http://localhost:3000/")).toBe(
      "http://localhost:3000",
    );
  });

  it("resolve baseURL usando fallback automático da Vercel quando BETTER_AUTH_URL não está definida", () => {
    expect(
      resolveAuthBaseUrl({
        VERCEL_PROJECT_PRODUCTION_URL: "goatclubs.vercel.app",
      }),
    ).toBe("https://goatclubs.vercel.app");
  });

  it("inclui todas as origens válidas de produção, preview e localhost em trustedOrigins", () => {
    const origins = resolveTrustedOrigins({
      BETTER_AUTH_URL: "https://goatclubs.vercel.app/",
      VERCEL_URL: "goatclubs-git-main-felps.vercel.app",
      VERCEL_PROJECT_PRODUCTION_URL: "goatclubs.vercel.app",
    });

    expect(origins).toContain("https://goatclubs.vercel.app");
    expect(origins).toContain("https://goatclubs-git-main-felps.vercel.app");
    expect(origins).toContain("http://localhost:3000");
  });
});
