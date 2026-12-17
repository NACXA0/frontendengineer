# Personas copy — designer vs engineer surfaces and confirm rules

This document is the human-readable companion to `packages/plugin/src/ui/personas.ts`. It records which primary surfaces each persona sees by default, and the double-confirm rules that gate destructive actions.

## Primary surfaces

The shell chrome is shared, but the **default** left-rail panels and which right-inspector panels are "primary" differ by persona. The persona is selected implicitly from project config; the user can override the surface set, but override never changes the confirm rules.

### Designer (default)

| Surface | Primary? | Notes |
|---|---|---|
| Add | primary | Drag elements onto canvas |
| Pages | primary | Webflow Pages |
| Components | primary | Reusable component list |
| Navigator | primary | Outline / box tree |
| Assets | primary | Image / media library |
| Variables, Selectors, Libraries | secondary | Available but not on the default rail |
| Props Inspector | primary (right) | Edits flow through the same sync pathway |
| Loss Report | primary (default post-convert view) | Severity tiers + jump-to-annotate |
| Editor mount | primary | Onlook v1-final iframe preview |
| Changeset | secondary | Designer sees it on demand, not as primary |

### Engineer

| Surface | Primary? | Notes |
|---|---|---|
| Navigator | primary | Outline / box tree |
| Components | primary | Reusable component list |
| Libraries | primary | Adapter manifests + library override |
| Add, Pages, Variables, Selectors, Assets | secondary | Available but not on the default rail |
| Props Inspector | primary (right) | Edits flow through the same sync pathway |
| Loss Report | primary (default post-convert view) | Severity tiers + jump-to-annotate |
| Editor mount | primary | Onlook v1-final iframe preview |
| Changeset | primary | Engineer owns the write decision; this is primary chrome |

Both personas see the freshness badge on the active contract file and the sync hint in the top bar.

## Confirm rules

Confirm rules live in `packages/plugin/src/ui/personas.ts#CONFIRM_RULES`. Only `info` / `warn` / `block` status templates are allowed.

| Category | Level | Why | Copy (zh / en) |
|---|---|---|---|
| `override` | **double** | Overriding writes back to the main component and affects all instances. The second confirm is what writes. | "覆盖库 / override？覆盖后会写回主组件，影响所有实例。第二次确认才会落盘。" / "Override library / override? Overriding writes back to the main component and affects all instances. The second confirm is what writes." |
| `orphan-delete` | **double** | The backing shape is gone from canvas; deleting loses registry re-binding. The second confirm is what removes. | "删除孤立标注？孤立标注对应的形状已不在画布。删除后无法从注册表回捞。第二次确认才会移除。" / "Delete orphan annotation? The shape backing this orphan annotation is gone from canvas. Deleting it loses registry re-binding. The second confirm is what removes." |
| `remove-annotation` | single | Annotation is removed from pluginData; the code binding stays in registry until the next export. | "移除标注？标注从 pluginData 移除，对应代码绑定保留在 registry 直到下次导出。" / "Remove annotation? Annotation is removed from pluginData. The code binding stays in registry until the next export." |
| `promote-instance` | **double** | Promotion turns the instance into a main component and migrates the original main's annotation. The second confirm is what restructures canvas. | "将实例提升为主组件？提升后实例变主组件，原主组件的标注迁移过来。第二次确认才会改写画布结构。" / "Promote instance to main? Promotion turns the instance into a main component and migrates the original main's annotation. The second confirm is what restructures canvas." |

### Double-confirm flow

A double-confirm dialog has two states:

1. `single` — the first click shows "下一步 / Next".
2. `double` — the second click shows the final action button (styled as danger).

The user can cancel at either state. Only the second click writes.

## Status templates

Only three levels are allowed for status messages (see `packages/plugin/src/ui/personas.ts#STATUS_TEMPLATES`):

| Level | When | Example |
|---|---|---|
| `info` | Something happened, no risk | "Override applied to main component." |
| `warn` | Something happened, but with drift / loss | "Orphan annotation removed from registry." + warn line "The backing shape is gone from canvas. Registry re-binding is no longer possible." |
| `block` | Cannot proceed; tells the user what to do next | "This shape has no pluginData writer." (rendered as a block when a write is attempted on an unsupported shape) |

Any other level (e.g. `error`, `success`) is rejected by `assertStatusLevel`.

## Notes

- Onlook v1-final: browser-native, no cloud sandbox, CLI write path only.
- The plugin never auto-commits. Confirming routes through the CLI write path.
- Lucide icons in chrome (not Onlook brand).
