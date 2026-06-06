import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { Command } from "commander";
import {
  intro,
  outro,
  text,
  isCancel,
  cancel,
  spinner,
  note,
} from "@clack/prompts";
import { getConfig } from "../core/config.js";
import { loadState } from "../core/state.js";
import { generateArticles } from "../core/generator.js";
import { publish } from "../core/publisher.js";
import { getAdapters } from "../adapters/index.js";
import { logger } from "../util/logger.js";
import type { EventContext, Lang, PublishResult } from "../core/types.js";

/** Split a comma list flag into trimmed, non-empty entries. */
function parseList(value: string): string[] {
  return value
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

/** Resolve the requested languages from the --lang flag. */
function resolveLangs(lang: string): Lang[] {
  if (lang === "both") return ["ja", "en"];
  if (lang === "ja" || lang === "en") return [lang];
  throw new Error(`Invalid --lang '${lang}'. Use ja | en | both.`);
}

/** Read an EventContext from a YAML or JSON file in cwd. */
async function readContextFile(file: string): Promise<EventContext> {
  const raw = await readFile(file, "utf8");
  // `init` writes JSON; we parse JSON here as the primary format.
  return JSON.parse(raw) as EventContext;
}

async function handleInit(): Promise<void> {
  intro("📮  dengon init — describe your tech event");

  const name = await text({
    message: "Event name?",
    placeholder: "Next.js Conf 2026",
    validate: (v) => (v.trim() ? undefined : "Event name is required."),
  });
  if (isCancel(name)) return cancel("Cancelled.");

  const date = await text({ message: "Date? (optional)", placeholder: "2026-06-01" });
  if (isCancel(date)) return cancel("Cancelled.");

  const location = await text({ message: "Location? (optional)", placeholder: "Tokyo" });
  if (isCancel(location)) return cancel("Cancelled.");

  const topics = await text({
    message: "Topics? (comma-separated, optional)",
    placeholder: "react, edge, ai",
  });
  if (isCancel(topics)) return cancel("Cancelled.");

  const impressions = await text({
    message: "Your impressions / notes? (optional)",
    placeholder: "Loved the talk on streaming SSR...",
  });
  if (isCancel(impressions)) return cancel("Cancelled.");

  const links = await text({
    message: "Relevant links? (comma-separated, optional)",
    placeholder: "https://nextjs.org/conf",
  });
  if (isCancel(links)) return cancel("Cancelled.");

  const context: EventContext = {
    name: String(name).trim(),
    date: date ? String(date).trim() || undefined : undefined,
    location: location ? String(location).trim() || undefined : undefined,
    topics: topics ? parseList(String(topics)) : undefined,
    impressions: impressions ? String(impressions).trim() || undefined : undefined,
    links: links ? parseList(String(links)) : undefined,
  };

  const outPath = join(process.cwd(), "event.json");
  await writeFile(outPath, JSON.stringify(context, null, 2), "utf8");

  note(outPath, "Saved event context");
  outro("✅  Ready! Run `dengon post --dry-run` to preview.");
}

interface PostOptions {
  dryRun: boolean;
  publish: boolean;
  platforms: string;
  lang: string;
}

async function handlePost(contextFile: string | undefined, opts: PostOptions): Promise<void> {
  intro("📮  dengon post");

  const file = contextFile ?? "event.json";
  let context: EventContext;
  try {
    context = await readContextFile(file);
  } catch {
    cancel(`Could not read context file '${file}'. Run \`dengon init\` first.`);
    process.exitCode = 1;
    return;
  }

  const langs = resolveLangs(opts.lang);
  const platformIds = parseList(opts.platforms);
  const draft = !opts.publish;

  const config = await getConfig();
  if (!opts.dryRun && !config.anthropicApiKey) {
    cancel("Missing ANTHROPIC_API_KEY. Set it to generate articles.");
    process.exitCode = 1;
    return;
  }

  const adapters = getAdapters(platformIds);
  const state = await loadState();

  // --- Generate ---
  const gen = spinner();
  gen.start(`Generating ${langs.join(" + ")} article(s) with AI`);
  let results: PublishResult[];
  try {
    const generated = await generateArticles(context, langs, config.anthropicApiKey ?? "");
    gen.stop("Articles generated.");

    if (opts.dryRun) {
      for (const lang of langs) {
        const article = generated[lang];
        if (!article) continue;
        note(
          `# ${article.title}\n\n${article.bodyMarkdown}`,
          `[${lang}] tags: ${article.tags.join(", ")}`,
        );
      }
    }

    // --- Publish ---
    const pub = spinner();
    pub.start(opts.dryRun ? "Rendering (dry-run, no API calls)" : draft ? "Publishing drafts" : "Publishing live");
    results = await publish(generated, adapters, {
      langs,
      draft,
      dryRun: opts.dryRun,
      canonicalPlatform: config.canonicalPlatform,
      state,
    });
    pub.stop(opts.dryRun ? "Render complete." : "Publish complete.");
  } catch (err) {
    gen.stop("Failed.");
    logger.error(err instanceof Error ? err.message : String(err));
    process.exitCode = 1;
    return;
  }

  // --- Summary ---
  printSummary(results);
  outro(draft && !opts.dryRun ? "📝  Published as drafts. Review, then publish live with --publish." : "✨  Done.");
}

/** Print a final summary table of publish results. */
function printSummary(results: PublishResult[]): void {
  const rows = results.map((r) => {
    const status = r.status.padEnd(8);
    const platform = r.platform.padEnd(6);
    const detail = r.url ?? r.error ?? "";
    return `${platform} ${r.lang}  ${status}  ${detail}`;
  });
  note(["platform lang  status    url / error", ...rows].join("\n"), "Summary");
}

/** Build the commander program. */
export function buildProgram(): Command {
  const program = new Command();

  program
    .name("dengon")
    .description("Write once, cross-post your tech-event reports everywhere.")
    .version("0.1.0");

  program
    .command("init")
    .description("Interactively create an event context file (event.json).")
    .action(async () => {
      await handleInit();
    });

  program
    .command("post")
    .description("Generate bilingual articles and publish (draft by default).")
    .argument("[contextFile]", "path to the event context file", "event.json")
    .option("--dry-run", "generate + render and print, without calling platform APIs", false)
    .option("--publish", "publish live instead of as a draft (default is draft)", false)
    .option("--platforms <list>", "comma-separated platform ids", "qiita,devto")
    .option("--lang <lang>", "ja | en | both", "both")
    .action(async (contextFile: string | undefined, opts: PostOptions) => {
      await handlePost(contextFile, opts);
    });

  return program;
}
