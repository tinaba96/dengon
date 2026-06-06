import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import type { StateRecord, StateStore } from "./types.js";

const STATE_DIR = join(process.cwd(), ".dengon");
const STATE_FILE = join(STATE_DIR, "state.json");

/**
 * JSON file-backed state store at ./.dengon/state.json.
 *
 * Maps a content key (e.g. `${platform}:${lang}:${slug-or-eventname}`) to the
 * published post record, enabling idempotent update-vs-create later.
 */
class JsonStateStore implements StateStore {
  private readonly data: Record<string, StateRecord>;

  constructor(data: Record<string, StateRecord>) {
    this.data = data;
  }

  get(key: string): StateRecord | undefined {
    return this.data[key];
  }

  set(key: string, value: StateRecord): void {
    this.data[key] = value;
  }

  async save(): Promise<void> {
    await mkdir(dirname(STATE_FILE), { recursive: true });
    await writeFile(STATE_FILE, JSON.stringify(this.data, null, 2), "utf8");
  }
}

/** Load (or initialize) the local state store. Creates .dengon/ on save. */
export async function loadState(): Promise<StateStore> {
  try {
    const raw = await readFile(STATE_FILE, "utf8");
    return new JsonStateStore(JSON.parse(raw) as Record<string, StateRecord>);
  } catch {
    return new JsonStateStore({});
  }
}

/** Build the canonical content key for a published post. */
export function contentKey(platform: string, lang: string, eventName: string): string {
  const slug = eventName.trim().toLowerCase().replace(/\s+/g, "-");
  return `${platform}:${lang}:${slug}`;
}
