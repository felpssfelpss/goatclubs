export const ALLOWED_IMAGE_MIME_TYPES = [
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/gif",
] as const;

export type AllowedImageMimeType = (typeof ALLOWED_IMAGE_MIME_TYPES)[number];

const EXTENSION_BY_MIME: Record<AllowedImageMimeType, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
  "image/gif": "gif",
};

/**
 * Valida a assinatura binária (magic bytes) real do buffer da imagem.
 * Nunca confia apenas em file.type ou na extensão enviada pelo navegador.
 */
export function detectImageMimeFromBuffer(
  buffer: Buffer,
): AllowedImageMimeType | null {
  if (buffer.length < 12) return null;

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return "image/png";
  }

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return "image/jpeg";
  }

  // GIF: GIF87a ou GIF89a
  const gifHeader = buffer.subarray(0, 6).toString("ascii");
  if (gifHeader === "GIF87a" || gifHeader === "GIF89a") {
    return "image/gif";
  }

  // WebP: RIFF....WEBP
  const riff = buffer.subarray(0, 4).toString("ascii");
  const webp = buffer.subarray(8, 12).toString("ascii");
  if (riff === "RIFF" && webp === "WEBP") {
    return "image/webp";
  }

  return null;
}

export function getExtensionForMime(mime: AllowedImageMimeType): string {
  return EXTENSION_BY_MIME[mime];
}

export function validateImageBuffer(input: {
  buffer: Buffer;
  maxUploadMb: number;
}): { ok: true; mimeType: AllowedImageMimeType; extension: string } | { ok: false; error: string } {
  const maxBytes = input.maxUploadMb * 1024 * 1024;

  if (input.buffer.byteLength === 0) {
    return { ok: false, error: "Arquivo vazio." };
  }

  if (input.buffer.byteLength > maxBytes) {
    return {
      ok: false,
      error: `Arquivo excede o limite configurado de ${input.maxUploadMb} MB.`,
    };
  }

  const detectedMime = detectImageMimeFromBuffer(input.buffer);
  if (!detectedMime) {
    return {
      ok: false,
      error:
        "Formato de imagem inválido ou não suportado. Use PNG, JPG, JPEG, WebP ou GIF.",
    };
  }

  return {
    ok: true,
    mimeType: detectedMime,
    extension: getExtensionForMime(detectedMime),
  };
}
