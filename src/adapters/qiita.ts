import { ofetch } from "ofetch";
import { getConfig } from "../core/config.js";
import type { PlatformAdapter, PublishCtx, PublishResult, RenderedArticle } from "../core/types.js";

const QIITA_API = "https://qiita.com/api/v2/items";

interface QiitaItemResponse {
  id: string;
  url: string;
}

/**
 * Qiita adapter (Japanese).
 *
 * Qiita has no native "draft" — we use `private: true` for drafts so the post
 * exists but is unlisted.
 */
export const qiitaAdapter: PlatformAdapter = {
  id: "qiita",
  supportedLangs: ["ja"],
  capabilities: { draft: true, tags: true, canonicalUrl: false, images: true },

  async publish(article: RenderedArticle, ctx: PublishCtx): Promise<PublishResult> {
    if (ctx.dryRun) {
      return { platform: "qiita", lang: article.lang, status: "dry-run" };
    }

    const config = await getConfig();
    if (!config.qiitaToken) {
      return {
        platform: "qiita",
        lang: article.lang,
        status: "error",
        error: "Missing QIITA_TOKEN. Set it in your environment or ~/.config/dengon/config.json.",
      };
    }

    try {
      const res = await ofetch<QiitaItemResponse>(QIITA_API, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${config.qiitaToken}`,
          "Content-Type": "application/json",
        },
        body: {
          title: article.title,
          body: article.bodyMarkdown,
          tags: article.tags.map((name) => ({ name })),
          private: ctx.draft,
          tweet: false,
        },
      });

      return {
        platform: "qiita",
        lang: article.lang,
        status: "created",
        url: res.url,
        id: res.id,
      };
    } catch (err) {
      return {
        platform: "qiita",
        lang: article.lang,
        status: "error",
        error: err instanceof Error ? err.message : String(err),
      };
    }
  },
};
