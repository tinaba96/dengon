# 📮 dengon

> Write once, post everywhere. dengon turns your tech-event notes into polished blog posts in Japanese **and** English with AI, then cross-posts them to multiple blogging platforms.

[![npm](https://img.shields.io/badge/npm-dengon-cb3837)](https://www.npmjs.com/package/dengon)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](./LICENSE)
[![Node](https://img.shields.io/badge/node-%3E%3D20-3c873a)](https://nodejs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-ESM-3178c6)](https://www.typescriptlang.org/)

> **dengon** (伝言) is Japanese for *"a message you pass along."* That's the whole idea: you hand it your experience, it carries the word to the world.

## What is this?

**dengon** is a CLI for writing recaps of tech events — conferences, meetups, hackathons, workshops.

Give it the event details and your impressions, and Claude writes **a Japanese post and an English post at the same time**, then publishes them to **Qiita** and **dev.to** for you. Everything goes out as a **draft by default**, so nothing is published until you say so.

"Great meetup — I'd love to write it up, but doing it in both Japanese and English is a pain…" → solved in one line: `dengon post`.

## Features

- 🌏 **Write once, reach everywhere** — one set of event notes becomes posts tailored for both domestic and international audiences.
- 🤖 **Bilingual AI generation** — Claude writes native-quality tech posts in each language.
- 🛟 **Draft-first, safe by default** — posts are drafts until you pass `--publish`.
- 🧩 **Pluggable adapters** — add a platform by writing one adapter; nothing else changes.

## Supported platforms

| Platform | Language | Status |
| --- | --- | --- |
| Qiita | Japanese | ✅ Supported |
| dev.to | English | ✅ Supported |
| Zenn / Hatena Blog / Hashnode / WordPress | — | 🚧 Planned |
| note / Medium | — | ⏳ Under consideration |

## Quick start

```bash
# 1. Install
npm install -g dengon

# 2. Configure API keys (.env or environment variables)
cp .env.example .env
#   ANTHROPIC_API_KEY=...
#   QIITA_TOKEN=...
#   DEVTO_API_KEY=...

# 3. Describe your event interactively
dengon init

# 4. Preview the drafts first (never touches the network)
dengon post --dry-run

# 5. Publish as drafts
dengon post

# 6. Publish live
dengon post --publish
```

## Configuration

| Environment variable | Purpose |
| --- | --- |
| `ANTHROPIC_API_KEY` | Claude API key used to generate posts |
| `QIITA_TOKEN` | Token for publishing to Qiita |
| `DEVTO_API_KEY` | API key for publishing to dev.to |
| `DENGON_MODEL` | Claude model to use (default: `claude-opus-4-8`) |

In addition to environment variables, you can configure dengon via `~/.config/dengon/config.json` (e.g. `defaultPlatforms`, `canonicalPlatform`).

### `dengon post` flags

| Flag | Description |
| --- | --- |
| `--dry-run` | Generate and render only, then print. Never calls platform APIs. |
| `--publish` | Publish live instead of as a draft (drafts are the default). |
| `--platforms <list>` | Comma-separated target platforms (default: `qiita,devto`). |
| `--lang <ja\|en\|both>` | Language(s) to generate (default: `both`). |

## Architecture

```
src/
  index.ts          Entry point
  cli/              commander-based CLI (init / post)
  core/
    types.ts        Domain types
    config.ts       Loads env vars + config file (zod)
    generator.ts    Article generation via Claude
    transformer.ts  Per-platform formatting
    publisher.ts    Orchestrates generate -> render -> publish
    state.ts        Persists publish state in ./.dengon/state.json
  adapters/
    index.ts        Adapter registry
    qiita.ts        Qiita adapter (Japanese)
    devto.ts        dev.to adapter (English)
  util/
    logger.ts       Logging helpers
```

To support a new platform, implement `PlatformAdapter` and register it in `adapters/index.ts` — that's it.

## Roadmap

- **Phase 1 (current)** — JP/EN cross-posting to Qiita and dev.to, draft by default.
- **Phase 2** — Zenn and Hatena Blog support, image uploads, richer `canonical_url` handling.
- **Phase 3** — Updating existing posts (idempotent updates), templates / tone settings.
- **Phase 4** — Hashnode, WordPress, note, Medium, and scheduled publishing.

## License

[MIT](./LICENSE) © 2026 tinaba96
