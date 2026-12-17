# Golden path — 10-step first journey

The happy-path a first-time user follows from "no plugin open" to "code written to disk, freshness badge synced." Each step records the UI the user sees, what they wait on, the visible state after the step, and the failure copy if it goes wrong.

> Fixture: `fixtures/sample-kit/` ships a sample board IR (`board.ir.json`), two pre-registered components (`Button`, `Badge` in `registry.json`), and one pre-annotation on `btn-main` (`annotations.json`) so this journey can be walked in under a minute. The e2e fixture marker is `fixtures/sample-kit/e2e.marker.json`.

## Step 1 — Open the plugin

- **UI**: The plugin iframe loads. Shell chrome (top bar, left rail, stage, right inspector) renders. Locale defaults to `zh`.
- **Wait**: First paint ≤100ms; full chrome interactive <3s (see `docs/editor/perf-budget.md`).
- **Visible state**: Connection reads "断线可导出 zip" (offline-zip). The left rail `navigator` panel is open. The stage shows the sample board preview.
- **Failure copy**: If the shell fails to render, the iframe shows "插件加载失败 — 重试" (block). This is the only step where a failure blocks the whole journey.

## Step 2 — Pair with the CLI

- **UI**: User runs `npx frontendengineer watch`, pastes the token into the wizard.
- **Wait**: WebSocket handshake <1s after token paste.
- **Visible state**: Connection flips to "已连接". The wizard closes. The sync hint reads "已连接 CLI".
- **Failure copy**: Wrong token → close code `4401` → warn: "令牌错误，请重新粘贴。" Wrong protocol → close code `4409` → warn: "需要升级 CLI。" Either way the rule pipeline still runs (A-C3).

## Step 3 — Pick the sample board

- **UI**: User opens the Pages panel (left rail `pages`). The sample board "sample-board" is listed.
- **Wait**: Page switch <200ms (class→repaint budget).
- **Visible state**: The stage renders the sample board (`board.ir.json`: a `Button` component + a `Badge` component + an unannotated `Unannotated Card`). The navigator outline updates. The freshness badge reads "synced" on the active contract file.
- **Failure copy**: If the page tree is missing, empty state "尚无预览 No preview" (info).

## Step 4 — Switch to Edit mode

- **UI**: User clicks the "编辑" tab (top bar) or the mode segmented control.
- **Wait**: <100ms (selection highlight), no full reload.
- **Visible state**: Box-edit chrome appears (selection handles, right inspector). The left rail stays on the last panel.
- **Failure copy**: none.

## Step 5 — Select the first pre-registered component (`Button`)

- **UI**: User clicks `Button` in the Components panel (left rail `components`).
- **Wait**: <100ms selection; <300ms sync write-back to Penpot.
- **Visible state**: The right inspector shows the Props Inspector with the pre-annotation's editable props (`variant` enum: `solid` / `outline`). The code target line reads `src/components/ui/button#Button`. The freshness badge reads "synced".
- **Failure copy**: If the component has no annotation (e.g. `Badge` is pre-registered but not annotated), empty state "先标注一个组件 / annotate_first" (info).

## Step 6 — Edit a prop

- **UI**: User changes `variant` from `solid` to `outline` in the Props Inspector.
- **Wait**: Sync message emits on blur/change; pluginData write <300ms.
- **Visible state**: The prop value updates. The freshness badge stays "synced". The sync hint reads "已同步 → Penpot".
- **Failure copy**: If the shape has no pluginData writer → block: "该形状不支持 pluginData 写入。" If the user is on an instance → warn: "实例继承自主组件，编辑需在主组件上。"

## Step 7 — Annotate the second component (`Badge`)

- **UI**: User selects `Badge` (pre-registered in `registry.json` but not annotated), opens the Register panel.
- **Wait**: Annotate form <200ms.
- **Visible state**: The Register panel shows "登记组件" with the default code target `src/components/ui/badge#Badge` prefilled. Because the registry is non-empty, the empty-registry copy does NOT show.
- **Failure copy**: If the user somehow reaches the Register panel with an empty registry, the copy reads "登记第一个组件 / Register your first component" (info) — see `emptyStates.ts`.

## Step 8 — Export

- **UI**: User clicks the "导出" button (top-right) or hits `Cmd/Ctrl+Enter`.
- **Wait**: Rule export P95 ≤10s for ≤500 shapes (no SSIM in the first cut).
- **Visible state**: Connection briefly reads "正在导出". After completion, the Loss Report view opens as the default post-convert view. Severity tiers (block / suggest-annotate / ignore) are listed; the reduction line reads "本会话建议项已减少 N".
- **Failure copy**: Shape tree read failed → warn: "形状树读取失败，保留上一份 IR。可重试。" Registry corrupted → isolated, others continue, warn: "registry 条目已隔离。"

## Step 9 — Review the changeset

- **UI**: User opens the Changeset panel (right inspector or engineer persona's primary chrome).
- **Wait**: Diff render <200ms.
- **Visible state**: The panel lists file changes (added / modified / deleted / renamed) with diff fragments. A suggested commit message is shown. Two actions: "确认并写入" (Confirm and write) and "复制提交信息" (Copy commit message).
- **Failure copy**: Empty changeset → info: "本次导出没有可写入的文件变更。"

## Step 10 — Confirm the write

- **UI**: User clicks "确认并写入".
- **Wait**: CLI write path applies the changeset; CLI ack pushes `registry.changed` ≤2s after resolve (P95, no model time).
- **Visible state**: The changeset panel's pending flag clears. The freshness badge recomputes to "synced". The sync hint reads "变更集已通过 CLI 写盘路径落盘。"
- **Failure copy**: CLI down → warn: "CLI 断线，已改走 zip 导出。重连后补推 registry.changed。" Override / orphan-delete require double-confirm — see `personas.ts`. The plugin never auto-commits.

## Cross-cutting notes

- All failure copy uses only `info` / `warn` / `block` templates.
- The plugin never auto-commits. Confirm routes through the CLI write path only.
- Onlook v1-final: browser-native, no cloud sandbox, Sucrase preview in the iframe.
- Lucide icons in chrome (not Onlook brand).
