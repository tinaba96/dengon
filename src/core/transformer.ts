import type { Article, RenderedArticle } from "./types.js";

/** Normalize a tag string: trim, collapse whitespace. */
function normalizeTag(tag: string): string {
  return tag.trim().replace(/\s+/g, " ");
}

/** dev.to tags: lowercase, alphanumeric only, no spaces. */
function devtoTag(tag: string): string {
  return tag.toLowerCase().replace(/[^a-z0-9]/g, "");
}

/**
 * Render a generated article for a specific platform.
 * Applies per-platform tag normalization and metadata.
 */
export function renderForPlatform(
  article: Article,
  platform: string,
  canonicalUrl?: string,
): RenderedArticle {
  const base: RenderedArticle = {
    lang: article.lang,
    title: article.title,
    bodyMarkdown: article.bodyMarkdown,
    tags: article.tags.map(normalizeTag).filter(Boolean),
    canonicalUrl,
  };

  switch (platform) {
    case "qiita":
      // Qiita: normalized tag strings, capped at 5 (adapter wraps as objects).
      return { ...base, tags: base.tags.slice(0, 5) };

    case "devto":
      // dev.to: lowercased alphanumeric tags, max 4, plus canonical_url.
      return {
        ...base,
        tags: base.tags.map(devtoTag).filter(Boolean).slice(0, 4),
        frontmatter: canonicalUrl ? { canonical_url: canonicalUrl } : undefined,
      };

    default:
      return base;
  }
}
