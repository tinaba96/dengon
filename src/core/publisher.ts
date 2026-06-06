import { renderForPlatform } from "./transformer.js";
import { contentKey } from "./state.js";
import type {
  GeneratedArticles,
  Lang,
  PlatformAdapter,
  PublishCtx,
  PublishResult,
  StateStore,
} from "./types.js";

interface PublishOptions {
  langs: Lang[];
  draft: boolean;
  dryRun: boolean;
  canonicalPlatform: string;
  state: StateStore;
}

/**
 * Publish generated articles across adapters.
 *
 * For each adapter x each requested language the adapter supports, picks the
 * matching Article, renders it, resolves the canonical URL (the canonical
 * platform's known published URL from state, if any), and calls publish.
 */
export async function publish(
  generated: GeneratedArticles,
  adapters: PlatformAdapter[],
  opts: PublishOptions,
): Promise<PublishResult[]> {
  const results: PublishResult[] = [];

  for (const adapter of adapters) {
    // Only languages this adapter supports AND the caller requested.
    const langs = adapter.supportedLangs.filter((l) => opts.langs.includes(l));

    for (const lang of langs) {
      const article = generated[lang];
      if (!article) {
        results.push({
          platform: adapter.id,
          lang,
          status: "skipped",
          error: `No generated article for lang '${lang}'.`,
        });
        continue;
      }

      const canonicalUrl = resolveCanonicalUrl(
        opts.canonicalPlatform,
        adapter.id,
        lang,
        article.title,
        opts.state,
      );

      const rendered = renderForPlatform(article, adapter.id, canonicalUrl);
      const ctx: PublishCtx = {
        draft: opts.draft,
        dryRun: opts.dryRun,
        canonicalUrl,
        state: opts.state,
      };

      const result = await adapter.publish(rendered, ctx);
      results.push(result);

      // Record successful live publishes for idempotency + canonical resolution.
      if ((result.status === "created" || result.status === "updated") && result.url) {
        opts.state.set(contentKey(adapter.id, lang, article.title), {
          id: result.id,
          url: result.url,
          publishedAt: new Date().toISOString(),
        });
      }
    }
  }

  if (!opts.dryRun) {
    await opts.state.save();
  }

  return results;
}

/**
 * Decide the canonical URL for a post: the canonical platform's already-known
 * published URL for this content, if any. Otherwise undefined for now.
 */
function resolveCanonicalUrl(
  canonicalPlatform: string,
  currentPlatform: string,
  lang: Lang,
  title: string,
  state: StateStore,
): string | undefined {
  // The canonical platform is its own canonical source.
  if (currentPlatform === canonicalPlatform) return undefined;

  const record = state.get(contentKey(canonicalPlatform, lang, title));
  return record?.url;
}
