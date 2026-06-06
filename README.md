# 📮 dengon（伝言）

> 一度書けば、国内外へ。AI が日本語と英語で同時に書き上げ、複数のブログへ下書き投稿するクロスポスト CLI。

[![npm](https://img.shields.io/badge/npm-dengon-cb3837)](https://www.npmjs.com/package/dengon)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](./LICENSE)
[![Node](https://img.shields.io/badge/node-%3E%3D20-3c873a)](https://nodejs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-ESM-3178c6)](https://www.typescriptlang.org/)

## これは何？

**dengon** は、技術イベント（カンファレンス・勉強会・ハッカソンなど）の参加レポートを書くための CLI ツールです。
イベントの情報とあなたの感想を渡すだけで、Claude が **日本語と英語のブログ記事を同時に生成**し、
**Qiita** と **dev.to** へ自動で投稿します。デフォルトは下書き（draft）なので、安心して使えます。

「いい勉強会だったな。レポート書きたいけど、日本語と英語の両方は面倒…」を、`dengon post` の一行で解決します。

## 特徴

- 🌏 **一度書けば国内外へ** — ひとつのイベント情報から、国内向け・海外向けの記事を同時に展開
- 🤖 **AI で JP・EN 同時生成** — Claude が各言語でネイティブな技術ブログを執筆
- 🛟 **draft デフォルトで安全** — 既定では下書き投稿。`--publish` で初めて公開
- 🧩 **プラグイン型アダプタ** — プラットフォームごとのアダプタを追加するだけで投稿先を拡張可能

## 対応プラットフォーム

| プラットフォーム | 対応言語 | 状態 |
| --- | --- | --- |
| Qiita | 日本語 | ✅ 対応済み |
| dev.to | 英語 | ✅ 対応済み |
| Zenn / はてなブログ / Hashnode / WordPress | — | 🚧 予定 |
| note / Medium | — | ⏳ 検討中 |

## クイックスタート

```bash
# 1. インストール
npm install -g dengon

# 2. API キーを設定（.env または環境変数）
cp .env.example .env
#   ANTHROPIC_API_KEY=...
#   QIITA_TOKEN=...
#   DEVTO_API_KEY=...

# 3. イベント情報を対話的に作成
dengon init

# 4. まずは下書きをプレビュー（ネットワークに触れません）
dengon post --dry-run

# 5. 下書きとして投稿
dengon post

# 6. 公開する場合
dengon post --publish
```

## 設定

| 環境変数 | 用途 |
| --- | --- |
| `ANTHROPIC_API_KEY` | 記事生成に使う Claude API キー |
| `QIITA_TOKEN` | Qiita への投稿トークン |
| `DEVTO_API_KEY` | dev.to への投稿 API キー |
| `DENGON_MODEL` | 使用する Claude モデル（既定: `claude-opus-4-8`） |

環境変数のほか、`~/.config/dengon/config.json` でも設定できます（`defaultPlatforms`・`canonicalPlatform` など）。

### `dengon post` のフラグ

| フラグ | 説明 |
| --- | --- |
| `--dry-run` | 生成・整形して表示するだけ。プラットフォーム API は呼びません |
| `--publish` | 下書きではなく公開として投稿（既定は下書き） |
| `--platforms <list>` | 投稿先をカンマ区切りで指定（既定: `qiita,devto`） |
| `--lang <ja\|en\|both>` | 生成する言語（既定: `both`） |

## アーキテクチャ

```
src/
  index.ts          エントリポイント
  cli/              commander による CLI（init / post）
  core/
    types.ts        ドメイン型
    config.ts       環境変数 + 設定ファイルの読み込み（zod）
    generator.ts    Claude による記事生成
    transformer.ts  プラットフォーム別の整形
    publisher.ts    生成 → 整形 → 投稿のオーケストレーション
    state.ts        ./.dengon/state.json による投稿状態の保存
  adapters/
    index.ts        アダプタレジストリ
    qiita.ts        Qiita アダプタ（日本語）
    devto.ts        dev.to アダプタ（英語）
  util/
    logger.ts       ログ用ヘルパー
```

新しいプラットフォームへの対応は、`PlatformAdapter` を実装して `adapters/index.ts` に登録するだけです。

## ロードマップ

- **Phase 1（現在）** — Qiita・dev.to への JP/EN クロスポスト、draft デフォルト
- **Phase 2** — Zenn・はてなブログ対応、画像アップロード、`canonical_url` 連携の強化
- **Phase 3** — 既存記事の更新（idempotent update）、テンプレート / トーン設定
- **Phase 4** — Hashnode・WordPress・note・Medium、スケジュール投稿

## ライセンス

[MIT](./LICENSE) © 2026 tinaba96
