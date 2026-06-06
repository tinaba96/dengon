import { ofetch } from "ofetch";
import { getConfig } from "../core/config.js";
import type { PlatformAdapter, PublishCtx, PublishResult, RenderedArticle } from "../core/types.js";

const DEVTO_API = "https://dev.to/api/articles";

interface DevtoArticleResponse {
  id: number;
  url: string;
}

/**
 * dev.to adapter (international / English).
 *
 * `published: false` produces a draft. Supports a canonical_url for SEO when
 * the post is cross-posted from another platform.
 */
export const devtoAdapter: PlatformAdapter = {
  id: "devto",
  supportedLangs: ["en"],
  capabilities: { draft: true, tags: true, canonicalUrl: true, images: true },

  async publish(article: RenderedArticle, ctx: PublishCtx): Promise<PublishResult> {
    if (ctx.dryRun) {
      return { platform: "devto", lang: article.lang, status: "dry-run" };
    }

    const config = await getConfig();
    if (!config.devtoApiKey) {
      return {
        platform: "devto",
        lang: article.lang,
        status: "error",
        error: "Missing DEVTO_API_KEY. Set it in your environment or ~/.config/dengon/config.json.",
      };
    }

    try {
      const res = await ofetch<DevtoArticleResponse>(DEVTO_API, {
        method: "POST",
        headers: {
          "api-key": config.devtoApiKey,
          "Content-Type": "application/json",
        },
        body: {
          article: {
            title: article.title,
            body_markdown: article.bodyMarkdown,
            published: !ctx.draft,
            tags: article.tags.slice(0, 4),
            canonical_url: ctx.canonicalUrl,
          },
        },
      });

      return {
        platform: "devto",
        lang: article.lang,
        status: "created",
        url: res.url,
        id: String(res.id),
      };
    } catch (err) {
      return {
        platform: "devto",
        lang: article.lang,
        status: "error",
        error: err instanceof Error ? err.message : String(err),
      };
    }
  },
};
