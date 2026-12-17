import { describe, expect, it } from "vitest";
import { detectImageMimeFromBuffer, validateImageBuffer } from "./media";

describe("media magic-byte validation", () => {
  it("detects valid PNG, JPEG, GIF, and WebP buffers", () => {
    const png = Buffer.from([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
    ]);
    const jpg = Buffer.from([
      0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01,
    ]);
    const gif = Buffer.from("GIF89a000000", "ascii");
    const webp = Buffer.from("RIFF1234WEBP", "ascii");

    expect(detectImageMimeFromBuffer(png)).toBe("image/png");
    expect(detectImageMimeFromBuffer(jpg)).toBe("image/jpeg");
    expect(detectImageMimeFromBuffer(gif)).toBe("image/gif");
    expect(detectImageMimeFromBuffer(webp)).toBe("image/webp");
  });

  it("rejects spoofed non-image files (e.g., HTML/SVG/EXE)", () => {
    const fakeSvg = Buffer.from("<svg><script>alert(1)</script></svg>");
    const result = validateImageBuffer({ buffer: fakeSvg, maxUploadMb: 15 });
    expect(result.ok).toBe(false);
  });

  it("rejects files exceeding configured maxUploadMb", () => {
    const pngHeader = Buffer.from([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
    ]);
    const oversized = Buffer.concat([pngHeader, Buffer.alloc(2 * 1024 * 1024)]);
    const result = validateImageBuffer({ buffer: oversized, maxUploadMb: 1 });
    expect(result.ok).toBe(false);
  });
});
