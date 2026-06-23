# rpa-to-agent-migrator

> Point it at an existing **RPA workflow** (Power Automate / WinActor-style JSON) and get a **dependency-ordered migration plan** to an AI-agent design — with the steps that *can't* be auto-migrated flagged for you.

[![CI](https://github.com/takuyahoritacromtech/rpa-to-agent-migrator/actions/workflows/ci.yml/badge.svg)](https://github.com/takuyahoritacromtech/rpa-to-agent-migrator/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)
![Node](https://img.shields.io/badge/node-%3E%3D18.18-brightgreen)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6)

Teams with years of RPA (WinActor, Power Automate, UiPath) now want to move to AI agents — but the
hard part isn't the easy steps, it's knowing **which steps map cleanly to agent tools and which ones
(coordinate clicks, human approvals, legacy GUIs) need a human to rethink**. This tool reads a
workflow, validates and orders it, maps each step to an agent-tool candidate via a static catalog,
and lists exactly what needs review.

It is **deterministic** — it does not call an LLM at runtime — so results are reproducible and the
whole thing runs with **no API key**.

## 日本語の概要

長年RPA（WinActor / Power Automate）を回してきた現場が、AIエージェントへ移行したい——でも本当に難しいのは
簡単なステップではなく、「**どれがエージェントのツールにきれいに対応でき、どれ（座標クリック・人間の承認・
レガシーGUI操作）が人手で作り直すべきか**」の見極めです。このツールはワークフローを読み込み、検証し、依存
順に並べ、各ステップをエージェントのツール候補に静的カタログでマッピングし、レビューが必要な箇所を明示します。

- **実行時にLLMを呼ばない決定的ツール**（確信度はカタログ由来の静的値・APIキー不要・テスト100%決定的）。
- **2方言の正規化**：Power Automate風（`runAfter`）と WinActor風（`dependsOn`）を1つの内部表現へ。
- **依存グラフ**：トポロジカル順序・循環検出・孤立ステップ検出。
- **型付きエラー＋ヒント**、Zod検証、hexagonalな責務分離、27テスト。
- 生成物は「**移行プラン**」であって、エージェント実装そのものではありません（誇張しないための明記）。

## What it produces (`npm run demo`)

```
# Migration plan: Monthly invoice processing

**4/7** steps auto-mappable; **3** need review.

## Auto-mappable steps
| Step | RPA type | Agent tool | Confidence |
| --- | --- | --- | --- |
| Get_file_content  | Get_file_content          | read_file            | 92% |
| Extract_invoice   | AI_Builder_ExtractInvoice | document_extraction  | 85% |
| Update_ledger     | Excel_RunScript           | spreadsheet_script   | 70% |
| Notify_team       | Send_an_email             | send_email           | 90% |

## Needs review
- Enter_into_legacy_app (UIFlow_Desktop)        — UI_COORDINATE_DEPENDENT: screen-dependent, re-implement.
- Post_to_SAP (SAP_GuiScripting)                — UNMAPPED: no mapping; review manually.
- Approve_payment (Start_and_wait_for_an_approval) — HUMAN_DECISION: keep a human-in-the-loop step.
```

## Quick start

```bash
git clone https://github.com/takuyahoritacromtech/rpa-to-agent-migrator.git
cd rpa-to-agent-migrator && npm install && npm run build

# Migration plan (Markdown)
node dist/cli/index.js plan examples/power-automate-flow.json -f md

# Dependency graph as Mermaid
node dist/cli/index.js analyze examples/winactor-scenario.json -f mermaid

# Fail CI if any step needs human review
node dist/cli/index.js plan examples/power-automate-flow.json --strict
```

### As a library

```ts
import { MigrateWorkflowService, FsWorkflowLoader, planToMarkdown } from 'rpa-to-agent-migrator';

const plan = await new MigrateWorkflowService({ loader: new FsWorkflowLoader() }).run('flow.json');
console.log(planToMarkdown(plan));
console.log(plan.warnings); // the steps a human must rethink
```

## How it works

```
load (JSON) → parse/normalize (2 dialects → 1 model) → dependency graph (topo sort, cycles, orphans)
            → catalog mapping (RPA action → agent tool | manual reason) → migration plan + warnings
```

The **catalog** (`src/domain/catalog.ts`) is the heart: it maps common RPA action types to agent-tool
candidates with a confidence and rationale, and classifies the rest as manual
(`UI_COORDINATE_DEPENDENT`, `HUMAN_DECISION`, `MANUAL_HANDLING`) or `UNMAPPED`. Unknown types fall
through to `UNMAPPED` rather than pretending coverage.

## Design notes (and honest limits)

- **Deterministic, no LLM at runtime.** Confidences are static catalog values, not model output.
- **It outputs a plan, not an agent.** Generating runnable agent code is out of scope (roadmap).
- **The catalog is representative, not exhaustive.** ~15 common types + keyword heuristics; everything
  else is surfaced as `UNMAPPED` for a human — by design, so it never over-claims.
- **Inputs are normalized JSON** (see `examples/`). Reading real Power Automate `.zip`/Dataverse
  exports directly is roadmap.
- Same engineering bar as the author's other repos: typed errors with hints, Zod as the single source
  of truth, hexagonal layering, and tests covering the happy path **and** every error branch.

## Testing

```bash
npm run check   # typecheck + lint + test
```

27 unit tests cover dialect normalization, topological sort + cycle/orphan detection, the catalog
(auto/manual/heuristic/unmapped), plan building, the services (with a fake loader), the file loader
(every error code), the writers, and the typed errors.

## Roadmap

- [ ] Generate starter agent code (not just a plan)
- [ ] Read real Power Automate `.zip` / Dataverse exports
- [ ] Richer catalog + per-vendor packs (UiPath, Automation Anywhere)

## License

MIT © Takuya Horita
