import { homedir } from "node:os";
import { join } from "node:path";
import { readFile } from "node:fs/promises";
import { z } from "zod";

/** Schema for the optional ~/.config/dengon/config.json file. */
const fileConfigSchema = z
  .object({
    anthropicApiKey: z.string().optional(),
    qiitaToken: z.string().optional(),
    devtoApiKey: z.string().optional(),
    defaultPlatforms: z.array(z.string()).optional(),
    canonicalPlatform: z.string().optional(),
  })
  .partial();

type FileConfig = z.infer<typeof fileConfigSchema>;

/** Resolved configuration. Keys may be undefined; callers check per-need. */
export interface DengonConfig {
  anthropicApiKey?: string;
  qiitaToken?: string;
  devtoApiKey?: string;
  defaultPlatforms: string[];
  canonicalPlatform: string;
}

const CONFIG_PATH = join(homedir(), ".config", "dengon", "config.json");

async function loadFileConfig(): Promise<FileConfig> {
  try {
    const raw = await readFile(CONFIG_PATH, "utf8");
    const parsed = fileConfigSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : {};
  } catch {
    // Missing or unreadable config file is fine — env vars take over.
    return {};
  }
}

/**
 * Load configuration from environment variables, falling back to an optional
 * ~/.config/dengon/config.json. Never throws on missing keys.
 */
export async function getConfig(): Promise<DengonConfig> {
  const file = await loadFileConfig();

  return {
    anthropicApiKey: process.env.ANTHROPIC_API_KEY ?? file.anthropicApiKey,
    qiitaToken: process.env.QIITA_TOKEN ?? file.qiitaToken,
    devtoApiKey: process.env.DEVTO_API_KEY ?? file.devtoApiKey,
    defaultPlatforms: file.defaultPlatforms ?? ["qiita", "devto"],
    canonicalPlatform: file.canonicalPlatform ?? "devto",
  };
}
