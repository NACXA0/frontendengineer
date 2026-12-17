# Trigger matrix — when does the plugin pull / push?

This matrix records **when** the plugin re-reads Penpot shapes, re-runs annotation, regenerates code, or asks the CLI to ack. It also documents the absence of a documented Penpot shape-change subscription in this codebase at v1-final.

> **Status**: VERIFY AT RUNTIME. Penpot plugin API: no documented shape-change subscription in this codebase at v1-final — pull on user submit / regenerate. Re-probe on each Penpot release within 7 days (see S3 in `docs/产品设计文档PRD.md`).

The probe lives in `packages/plugin/src/adapter/shapeEvents.ts` and exports `hasShapeChangeSubscription(runtime)`. Until a live Penpot runtime is observed to expose a shape-change subscription, the function returns `false` and the plugin pulls shapes on the triggers below.

## Legend

| Col | Meaning |
|---|---|
| Trigger | The user or system event that starts the action |
| Direction | `pull` (Penpot → plugin) or `push` (plugin → Penpot / CLI) |
| Subscription | Whether a live shape-change subscription would replace this trigger |
| Failure copy | What the user sees if the action fails (info / warn / block — see `personas.ts`) |

## Matrix

| # | Trigger | Direction | Subscription | Failure copy |
|---|---|---|---|---|
| 1 | **Penpot change** (user edits a shape on canvas) | pull | No documented subscription at v1-final → pull on next user submit. If a subscription appears in a future Penpot release, this row becomes the subscription's handler. | warn: "画布已变。下次导出 / 标注时拉取最新形状。" / "Canvas changed. Latest shapes pulled on next export / annotate." |
| 2 | **Annotate upgrade** (user opens an annotated main component and edits a prop) | push (pluginData via `adapter/pluginData.ts`) + push (sync message via the `box.patch` / `library.override` pathway) | Not a subscription; the edit is user-initiated. | block: "该形状不支持 pluginData 写入。" / "This shape has no pluginData writer." — or warn: "实例继承自主组件，编辑需在主组件上。" / "Instance inherits from main; edit on the main component." |
| 3 | **Manual regenerate** (user clicks "重新生成" / Regenerate) | pull (Penpot → IR) → push (IR → CLI write path) | Not a subscription. Regenerate is the explicit, user-driven pull. | warn: "形状树读取失败，保留上一份 IR。可重试。" / "Shape tree read failed; previous IR retained. Retry." |
| 4 | **CLI ack** (CLI finishes a write and pushes `registry.changed`) | push (CLI → plugin over `ws://127.0.0.1:<port>/v1`) | Not a Penpot subscription; this is the daemon WebSocket push. | warn: "CLI 断线，预览与 zip 仍可用。重连后补推 registry.changed。" / "CLI disconnected — preview and zip still work. Reconnect picks up registry.changed." |

## Per-trigger detail

### 1. Penpot change

The plugin does **not** subscribe to live shape mutations at v1-final because the Penpot plugin API has no documented shape-change subscription in this codebase. Instead, the plugin pulls fresh shapes when the user triggers an export, an annotate action, or a manual regenerate. `adapter/shapeEvents.ts#hasShapeChangeSubscription()` returns `false` until a live runtime probe observes a subscription.

If a future Penpot release exposes a subscription, replace the body of `hasShapeChangeSubscription()` with the live check and wire the subscription's callback to refresh the IR + freshness badge. Until then, the badge recomputes on user submit / regenerate.

### 2. Annotate upgrade

An "annotate upgrade" is a user edit on an annotated main component's editable prop or slot. The flow:

1. User changes a value in the Props Inspector (`packages/plugin/src/ui/propsInspector.ts`).
2. The form emits a `props.commit` sync message in the same pathway as `box.patch` / `library.override` (see `packages/plugin/src/ui/messageRouter.ts`).
3. `applyPropEdit` / `applySlotEdit` validates the value, bumps `fieldVersions[field]`, and writes the updated annotation back to the shape's pluginData via `adapter/pluginData.ts#writeAnnotationToShape`.
4. The freshness badge recomputes (typically `synced` after a successful write; `code-changed` if the CLI later reports divergence).

Failure modes:
- Shape is not a main component → read-only view; the inspector shows the instance-inherits note.
- Shape has no pluginData writer → block: "该形状不支持 pluginData 写入。"

### 3. Manual regenerate

User-driven pull. The adapter reads shapes → IR → core compiles → CLI write path applies the changeset (see `packages/plugin/src/ui/changesetPanel.ts`). The changeset panel never auto-commits; the user confirms (or copies the commit message).

### 4. CLI ack

The daemon WebSocket (`ws://127.0.0.1:<port>/v1`, protocol 1) pushes `registry.changed` after a successful write. The plugin updates the registry in memory and recomputes freshness. If the daemon is down, the plugin keeps the last registry, previews still work, and export falls back to zip (see A-C3 in `docs/产品设计文档PRD.md`).

## Notes

- All failure copy uses only the `info` / `warn` / `block` status templates defined in `packages/plugin/src/ui/personas.ts`.
- Onlook v1-final is browser-native with no cloud sandbox. The CLI write path is the only commit path. The plugin never calls git directly.
- Lucide icons in the chrome (not Onlook brand).
