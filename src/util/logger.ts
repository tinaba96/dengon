import { log } from "@clack/prompts";

/** Tiny logging helpers built on @clack/prompts' log namespace. */
export const logger = {
  info: (msg: string) => log.info(msg),
  success: (msg: string) => log.success(msg),
  warn: (msg: string) => log.warn(msg),
  error: (msg: string) => log.error(msg),
};
