export interface TipTapNode {
  type?: string;
  text?: string;
  attrs?: Record<string, unknown>;
  marks?: Array<{ type: string; attrs?: Record<string, unknown> }>;
  content?: TipTapNode[];
}

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function sanitizeHref(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith("/") || trimmed.startsWith("#")) return trimmed;

  try {
    const parsed = new URL(trimmed);
    if (
      parsed.protocol === "https:" ||
      parsed.protocol === "http:" ||
      parsed.protocol === "mailto:"
    ) {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function sanitizeEmbedUrl(
  raw: string | null | undefined,
): { embedUrl: string; provider: "youtube" | "vimeo" | "twitch" } | null {
  if (!raw) return null;
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    return null;
  }

  if (url.protocol !== "https:" && url.protocol !== "http:") return null;
  const host = url.hostname.replace(/^www\./, "").toLowerCase();

  // YouTube
  if (host === "youtube.com" || host === "m.youtube.com") {
    const videoId =
      url.searchParams.get("v") ||
      url.pathname.match(/^\/(?:embed|shorts)\/([a-zA-Z0-9_-]{6,})/)?.[1];
    if (videoId && /^[a-zA-Z0-9_-]{6,}$/.test(videoId)) {
      return {
        provider: "youtube",
        embedUrl: `https://www.youtube-nocookie.com/embed/${videoId}`,
      };
    }
  }
  if (host === "youtu.be") {
    const videoId = url.pathname.slice(1).split("/")[0];
    if (videoId && /^[a-zA-Z0-9_-]{6,}$/.test(videoId)) {
      return {
        provider: "youtube",
        embedUrl: `https://www.youtube-nocookie.com/embed/${videoId}`,
      };
    }
  }

  // Vimeo
  if (host === "vimeo.com" || host === "player.vimeo.com") {
    const match = url.pathname.match(/\/(?:video\/)?(\d+)/);
    if (match?.[1]) {
      return {
        provider: "vimeo",
        embedUrl: `https://player.vimeo.com/video/${match[1]}`,
      };
    }
  }

  // Twitch clips / videos
  if (host === "twitch.tv" || host === "clips.twitch.tv") {
    const videoMatch = url.pathname.match(/^\/videos\/(\d+)/);
    if (videoMatch?.[1]) {
      return {
        provider: "twitch",
        embedUrl: `https://player.twitch.tv/?video=${videoMatch[1]}&parent=localhost`,
      };
    }
  }

  return null;
}

export function extractPlainTextFromTipTap(
  doc: Record<string, unknown> | null | undefined,
): string {
  if (!doc || typeof doc !== "object") return "";
  const chunks: string[] = [];

  function walk(node: TipTapNode) {
    if (typeof node.text === "string" && node.text.trim()) {
      chunks.push(node.text);
    }
    if (node.attrs) {
      if (typeof node.attrs.title === "string" && node.attrs.title.trim()) {
        chunks.push(node.attrs.title);
      }
      if (typeof node.attrs.caption === "string" && node.attrs.caption.trim()) {
        chunks.push(node.attrs.caption);
      }
      if (typeof node.attrs.summary === "string" && node.attrs.summary.trim()) {
        chunks.push(node.attrs.summary);
      }
    }
    if (Array.isArray(node.content)) {
      for (const child of node.content) {
        walk(child);
      }
    }
  }

  walk(doc as TipTapNode);
  return chunks.join(" ").replace(/\s+/g, " ").trim();
}

export interface ExtractedPostMediaRef {
  mediaId: string;
  usageType: "cover" | "content" | "gallery";
}

export function extractMediaRefsFromPost(input: {
  coverMediaId?: string | null;
  contentJson?: Record<string, unknown> | null;
}): ExtractedPostMediaRef[] {
  const refs: ExtractedPostMediaRef[] = [];
  const seen = new Set<string>();

  function pushRef(mediaId: unknown, usageType: "cover" | "content" | "gallery") {
    if (typeof mediaId !== "string" || !UUID_REGEX.test(mediaId)) return;
    const key = `${mediaId}:${usageType}`;
    if (seen.has(key)) return;
    seen.add(key);
    refs.push({ mediaId, usageType });
  }

  if (input.coverMediaId) {
    pushRef(input.coverMediaId, "cover");
  }

  function walk(node: TipTapNode) {
    if (node.type === "richImage" && node.attrs?.mediaId) {
      pushRef(node.attrs.mediaId, "content");
    }
    if (node.type === "imageGallery" && Array.isArray(node.attrs?.images)) {
      for (const img of node.attrs.images as Array<{ mediaId?: string }>) {
        if (img?.mediaId) pushRef(img.mediaId, "gallery");
      }
    }
    if (Array.isArray(node.content)) {
      for (const child of node.content) {
        walk(child);
      }
    }
  }

  if (input.contentJson && typeof input.contentJson === "object") {
    walk(input.contentJson as TipTapNode);
  }

  return refs;
}

export function extractFirstImageMediaId(
  contentJson?: Record<string, unknown> | null,
): string | null {
  const refs = extractMediaRefsFromPost({ contentJson });
  return refs[0]?.mediaId ?? null;
}
