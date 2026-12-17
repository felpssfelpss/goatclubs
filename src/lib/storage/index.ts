import type { StorageProvider } from "./types";
import { VercelBlobStorageProvider } from "./vercel-blob";

export function getStorageProvider(): StorageProvider {
  const provider = process.env.STORAGE_PROVIDER || "vercel-blob";

  if (provider === "vercel-blob") {
    return new VercelBlobStorageProvider();
  }

  throw new Error(
    `STORAGE_PROVIDER "${provider}" ainda não está configurado neste ambiente. Utilize "vercel-blob" (padrão ADR-002).`,
  );
}

export type { StorageProvider, StorageUploadInput, StorageUploadResult } from "./types";
