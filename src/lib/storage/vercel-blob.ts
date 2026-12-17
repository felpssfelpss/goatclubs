import { del, get, put } from "@vercel/blob";
import type {
  StorageProvider,
  StorageStreamResult,
  StorageUploadInput,
  StorageUploadResult,
} from "./types";

type BlobAccessMode = "private" | "public";

let detectedAccessMode: BlobAccessMode | null = null;

function getPreferredAccessMode(): BlobAccessMode {
  if (process.env.VERCEL_BLOB_ACCESS === "public") return "public";
  if (process.env.VERCEL_BLOB_ACCESS === "private") return "private";
  return detectedAccessMode ?? "private";
}

function inferAccessFromUrl(keyOrUrl: string): BlobAccessMode {
  if (keyOrUrl.includes(".public.blob.vercel-storage.com")) return "public";
  if (keyOrUrl.includes(".private.blob.vercel-storage.com")) return "private";
  return getPreferredAccessMode();
}

export class VercelBlobStorageProvider implements StorageProvider {
  readonly name = "vercel-blob" as const;

  private getToken(): string {
    const raw = process.env.BLOB_READ_WRITE_TOKEN;
    const token = raw?.trim().replace(/^["']|["']$/g, "");
    if (!token) {
      throw new Error(
        "BLOB_READ_WRITE_TOKEN não configurado. Configure o Vercel Blob nas variáveis de ambiente.",
      );
    }
    return token;
  }

  async upload(input: StorageUploadInput): Promise<StorageUploadResult> {
    const token = this.getToken();
    const initialAccess = getPreferredAccessMode();

    const tryPut = async (access: BlobAccessMode) =>
      put(input.key, input.body, {
        access,
        contentType: input.contentType,
        addRandomSuffix: false,
        token,
      });

    let blob;
    try {
      blob = await tryPut(initialAccess);
      detectedAccessMode = initialAccess;
    } catch (error) {
      const message = error instanceof Error ? error.message : "";
      const fallbackAccess: BlobAccessMode | null =
        initialAccess === "private" &&
        message.includes("Cannot use private access on a public store")
          ? "public"
          : initialAccess === "public" &&
              message.includes("Cannot use public access on a private store")
            ? "private"
            : null;

      if (!fallbackAccess) throw error;

      blob = await tryPut(fallbackAccess);
      detectedAccessMode = fallbackAccess;
    }

    return {
      provider: "vercel-blob",
      key: blob.pathname,
      url: blob.url,
      sizeBytes: input.body.byteLength,
      mimeType: input.contentType,
    };
  }

  async getStream(keyOrUrl: string): Promise<StorageStreamResult | null> {
    const token = this.getToken();
    const initialAccess = inferAccessFromUrl(keyOrUrl);

    const tryGet = async (access: BlobAccessMode) =>
      get(keyOrUrl, { access, token });

    let result;
    try {
      result = await tryGet(initialAccess);
    } catch (error) {
      const message = error instanceof Error ? error.message : "";
      const fallbackAccess: BlobAccessMode | null =
        initialAccess === "private" &&
        message.includes("Cannot use private access on a public store")
          ? "public"
          : initialAccess === "public" &&
              message.includes("Cannot use public access on a private store")
            ? "private"
            : null;

      if (!fallbackAccess) throw error;
      result = await tryGet(fallbackAccess);
    }

    if (!result || result.statusCode !== 200 || !result.stream) {
      return null;
    }

    return {
      stream: result.stream,
      contentType: result.blob.contentType,
    };
  }

  async delete(keyOrUrl: string): Promise<void> {
    const token = this.getToken();
    await del(keyOrUrl, { token });
  }
}
