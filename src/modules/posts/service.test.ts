import { describe, expect, it } from "vitest";
import {
  extractMediaRefsFromPost,
  extractPlainTextFromTipTap,
  sanitizeEmbedUrl,
  sanitizeHref,
} from "./service";

describe("posts TipTap service and sanitization", () => {
  it("sanitizes safe links and blocks javascript: XSS URLs", () => {
    expect(sanitizeHref("https://ea.com/fc")).toBe("https://ea.com/fc");
    expect(sanitizeHref("/builds")).toBe("/builds");
    expect(sanitizeHref("javascript:alert(1)")).toBeNull();
    expect(sanitizeHref("data:text/html,<script>alert(1)</script>")).toBeNull();
  });

  it("parses and sanitizes YouTube and Vimeo embed URLs while rejecting arbitrary hosts", () => {
    expect(sanitizeEmbedUrl("https://www.youtube.com/watch?v=dQw4w9WgXcQ")).toEqual({
      provider: "youtube",
      embedUrl: "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ",
    });
    expect(sanitizeEmbedUrl("https://youtu.be/dQw4w9WgXcQ")).toEqual({
      provider: "youtube",
      embedUrl: "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ",
    });
    expect(sanitizeEmbedUrl("https://vimeo.com/123456789")).toEqual({
      provider: "vimeo",
      embedUrl: "https://player.vimeo.com/video/123456789",
    });
    expect(sanitizeEmbedUrl("https://evil.example.com/embed")).toBeNull();
  });

  it("extracts plain text and deduplicated media references from TipTap JSON", () => {
    const coverId = "11111111-1111-4111-8111-111111111111";
    const imgId = "22222222-2222-4222-8222-222222222222";
    const galId = "33333333-3333-4333-8333-333333333333";

    const doc = {
      type: "doc",
      content: [
        { type: "heading", content: [{ type: "text", text: "Guia 11v11" }] },
        {
          type: "richImage",
          attrs: { mediaId: imgId, caption: "Print de atributos" },
        },
        {
          type: "imageGallery",
          attrs: { images: [{ mediaId: galId }, { mediaId: galId }] },
        },
      ],
    };

    expect(extractPlainTextFromTipTap(doc)).toBe("Guia 11v11 Print de atributos");
    expect(extractMediaRefsFromPost({ coverMediaId: coverId, contentJson: doc })).toEqual([
      { mediaId: coverId, usageType: "cover" },
      { mediaId: imgId, usageType: "content" },
      { mediaId: galId, usageType: "gallery" },
    ]);
  });
});
