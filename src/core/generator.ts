import Anthropic from "@anthropic-ai/sdk";
import type { Article, EventContext, GeneratedArticles, Lang } from "./types.js";

const DEFAULT_MODEL = "claude-opus-4-8";

/** Read the generation model from env, defaulting to a sensible current model. */
function getModel(): string {
  return process.env.DENGON_MODEL ?? DEFAULT_MODEL;
}

const LANG_LABEL: Record<Lang, string> = {
  ja: "Japanese (日本語)",
  en: "English",
};

const SYSTEM_PROMPT = [
  "You are an expert technical blogger who writes authentic, engaging recaps of",
  "tech events (conferences, meetups, hackathons, workshops).",
  "You write in the first person from the perspective of an attendee, weaving in",
  "concrete details and the author's personal impressions.",
  "Your posts are well-structured Markdown: a compelling intro, clear sections",
  "with headings, and a closing takeaway. You avoid generic filler and clichés.",
  "You ALWAYS respond with a single strict JSON object and nothing else.",
].join(" ");

/** Build the user prompt for one language. */
function buildPrompt(ctx: EventContext, lang: Lang): string {
  const lines: string[] = [
    `Write a polished tech-event report blog post in ${LANG_LABEL[lang]}.`,
    "",
    "Event context:",
    `- Name: ${ctx.name}`,
  ];
  if (ctx.date) lines.push(`- Date: ${ctx.date}`);
  if (ctx.location) lines.push(`- Location: ${ctx.location}`);
  if (ctx.topics?.length) lines.push(`- Topics: ${ctx.topics.join(", ")}`);
  if (ctx.impressions) lines.push(`- Author's impressions / notes: ${ctx.impressions}`);
  if (ctx.links?.length) lines.push(`- Relevant links: ${ctx.links.join(", ")}`);
  if (ctx.extra) lines.push(`- Extra context: ${ctx.extra}`);

  lines.push(
    "",
    "Respond with strict JSON matching exactly this shape:",
    "{",
    '  "title": string,        // an engaging post title',
    '  "bodyMarkdown": string, // the full post body in Markdown',
    '  "tags": string[],       // 3-5 relevant lowercase tags',
    '  "summary": string       // a one-sentence summary',
    "}",
    "",
    "Output ONLY the JSON object — no prose, no code fences.",
  );

  return lines.join("\n");
}

interface RawArticle {
  title: string;
  bodyMarkdown: string;
  tags: string[];
  summary?: string;
}

/**
 * Tolerantly parse the model's text response into a RawArticle.
 * Strips code fences and extracts the first JSON object if needed.
 */
function parseArticle(text: string): RawArticle {
  let candidate = text.trim();

  // Strip ```json ... ``` or ``` ... ``` fences.
  const fence = candidate.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fence) candidate = fence[1].trim();

  // Fall back to the first {...} block if there's surrounding prose.
  if (!candidate.startsWith("{")) {
    const brace = candidate.match(/\{[\s\S]*\}/);
    if (brace) candidate = brace[0];
  }

  const parsed = JSON.parse(candidate) as Partial<RawArticle>;
  if (typeof parsed.title !== "string" || typeof parsed.bodyMarkdown !== "string") {
    throw new Error("Model response missing required fields (title/bodyMarkdown).");
  }

  return {
    title: parsed.title,
    bodyMarkdown: parsed.bodyMarkdown,
    tags: Array.isArray(parsed.tags) ? parsed.tags.map(String) : [],
    summary: typeof parsed.summary === "string" ? parsed.summary : undefined,
  };
}

async function generateOne(
  client: Anthropic,
  ctx: EventContext,
  lang: Lang,
): Promise<Article> {
  const response = await client.messages.create({
    model: getModel(),
    max_tokens: 4096,
    system: SYSTEM_PROMPT,
    messages: [{ role: "user", content: buildPrompt(ctx, lang) }],
  });

  const text = response.content
    .filter((b): b is Anthropic.TextBlock => b.type === "text")
    .map((b) => b.text)
    .join("");

  const raw = parseArticle(text);
  return {
    lang,
    title: raw.title,
    bodyMarkdown: raw.bodyMarkdown,
    tags: raw.tags,
    summary: raw.summary,
  };
}

/**
 * Generate bilingual tech-event articles from an EventContext.
 * Calls the Claude API once per requested language.
 */
export async function generateArticles(
  ctx: EventContext,
  langs: Lang[],
  apiKey: string,
): Promise<GeneratedArticles> {
  const client = new Anthropic({ apiKey });
  const result: GeneratedArticles = {};

  for (const lang of langs) {
    result[lang] = await generateOne(client, ctx, lang);
  }

  return result;
}
