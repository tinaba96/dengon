import type { PlatformAdapter } from "../core/types.js";
import { qiitaAdapter } from "./qiita.js";
import { devtoAdapter } from "./devto.js";

const REGISTRY: Record<string, PlatformAdapter> = {
  qiita: qiitaAdapter,
  devto: devtoAdapter,
};

/** Resolve adapters by id. Throws a clear error on an unknown platform id. */
export function getAdapters(ids: string[]): PlatformAdapter[] {
  return ids.map((id) => {
    const adapter = REGISTRY[id];
    if (!adapter) {
      const known = Object.keys(REGISTRY).join(", ");
      throw new Error(`Unknown platform '${id}'. Available platforms: ${known}.`);
    }
    return adapter;
  });
}
