# Performance budget — editor embed

The budgets below are for the Onlook v1-final embedded editor track-change (browser-native, no cloud sandbox, CLI write path). They complement the non-functional budgets in `docs/产品设计文档PRD.md §20` and are measured against `fixtures/sample-kit/` and the 500-node fixture set.

## Budgets

| Budget | Target | Measurement | Notes |
|---|---|---|---|
| First interactive | <3s | From plugin iframe load to the editor mount's `data-fe-ready="1"` | The editor iframe must report ready within 3s on a warm connection. The shell chrome paints earlier (first paint ≤100ms); this budget is for the editor's own React tree. |
| Class → repaint | <200ms | From a class/prop change on a selected node to the stage repainting | Covers box-edit patches and the editor's React HMR-style repaint. No full reload. |
| 500 nodes, no full reload | required | A 500-node board must edit without a full page reload | The shell must diff-patch the stage; reloading the whole iframe on every edit is a budget violation. |

## Measurement method

- First interactive: time from `window.performance.timing.navigationStart` (or `performance.now()` at iframe load) to the `fe-editor-root` iframe's `data-fe-ready="1"` attribute set by `editorMountBootScript`. Fixtures assert this attribute flips within 3000ms.
- Class → repaint: time from a `box.patch` sync message to the next `MutationObserver` batch on `.fe-device`. P95 <200ms on the 500-node fixture.
- 500 nodes, no full reload: a script that applies 50 patches to a 500-node board and asserts the iframe element's `src` does not change and the iframe is not recreated. The stage's `data-page-id` may update, but the iframe host node identity persists.

## What does NOT count against this budget

- SSIM visual self-check (separate budget in `docs/产品设计文档PRD.md §20`, P95 ≤30s per viewport, third cut).
- CLI write path latency (separate budget: resolve → badge P95 ≤2s, no model time).
- Rule export P95 ≤10s for ≤500 shapes (already in `docs/产品设计文档PRD.md §20`).

## What violates this budget

- The editor iframe reloads on every class change → "class → repaint" budget violation.
- The editor mount takes >3s to flip `data-fe-ready` → "first interactive" violation. Fix by shipping a smaller Sucrase preview bundle or lazy-loading the editor's heavier panels.
- A 500-node board forces a full stage reload → "no full reload" violation. Fix by ensuring the stage diff-patches (`renderBoxTreeHtml` already supports this).

## Notes

- Onlook v1-final: browser-native, no cloud sandbox. The editor transpiles with Sucrase inside the iframe; the plugin never ships a writable code buffer (A-C5).
- CLI write path only — no git from the plugin. The changeset panel never auto-commits.
- Lucide icons in chrome (not Onlook brand).
