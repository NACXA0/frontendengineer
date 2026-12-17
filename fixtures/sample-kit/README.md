# Sample kit — 1-minute golden path

This fixture kit ships the minimum needed to walk the golden path (`docs/editor/golden-path.md`) in under a minute: a sample board IR, two pre-registered components, and one pre-annotation.

## Files

| File | What it is |
|---|---|
| `board.ir.json` | A 5-node sample board IR (`frame-hero` frame containing a `Button` component with a `slot:label` text child, a `Badge` component, and an unannotated `Unannotated Card` frame). Loaded as the `sample-board` page. |
| `registry.json` | A registry with two pre-registered components: `Button` (`src/components/ui/button#Button`, props `variant`/`label`) and `Badge` (`src/components/ui/badge#Badge`, props `tone`). Both at `L0`. |
| `annotations.json` | One pre-annotation on `btn-main` (`Button`) with one slot (`label` → `slot-label`, text "Continue") and one editable prop (`variant` enum: `solid` / `outline`, default `solid`). |
| `e2e.marker.json` | The e2e fixture marker. Tests that walk the golden path look for this file to confirm they're loading the kit. Records `goldenPathTargetStep: 7` and `oneMinute: true`. |

## 1-minute path

1. **Open the plugin** with this kit as the workspace. The shell loads `board.ir.json` as the `sample-board` page.
2. **Pair with the CLI** — `npx frontendengineer watch`, paste the token. Connection flips to "已连接".
3. **Switch to Edit** (top bar `编辑`).
4. **Select `Button`** in the Components panel. The Props Inspector shows the pre-annotation's `variant` prop. The code target reads `src/components/ui/button#Button`.
5. **Edit `variant`** (`solid` → `outline`) — the sync message emits; pluginData writes back; freshness stays "synced".
6. **Select `Badge`** — it's pre-registered but NOT annotated. Open the Register panel; the empty-registry copy does NOT show because the registry is non-empty.
7. **Export** — the Loss Report opens as the default post-convert view. Severity tiers + reduction line shown.
8. **Review the Changeset** — file changes + suggested commit message shown. "确认并写入" routes through the CLI write path. "复制提交信息" copies the commit message.
9. **Confirm** — the freshness badge recomputes to "synced". Done.

Total: under a minute once the CLI is paired.

## Notes

- Onlook v1-final: browser-native, no cloud sandbox, Sucrase preview in the iframe.
- CLI write path only — no git from the plugin. The changeset panel never auto-commits.
- Lucide icons in chrome (not Onlook brand).
- The pre-annotation is `sourceOfTruth: design`; re-export after editing in code will trip `code-changed` freshness.
