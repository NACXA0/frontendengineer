# Vendored Onlook Desktop (main)

## Source

| Field | Value |
|---|---|
| Upstream | https://github.com/onlook-dev/onlook |
| Branch | `main` |
| Commit | `0c2c8fa4722daaaf94b5a889d73c31d179ef8f09` |
| License | Apache-2.0 |
| Copied | 2026-12-17 |

## Freeze statement

One-shot vendor copy of **desktop** editor UI reference (`apps/studio` renderer slices + `@studio/i18n` locale JSON). We do **not** ship Electron or agent-host. Runtime shell lives in `packages/editor/src/desktop/` and adapts Frame → local Sucrase iframe.

**Project Chat** is restored in the runtime tree (right panel + inline element bubble) by adapting vendored chip / attachment UI. The plugin host does **not** spawn Claude Code / Codex harnesses (Electron `agent-host` only). Instead Chat hands off to optional **MCP agent apps** (Cursor, OpenCode, Claude Code, Codex, VS Code) via config snippets + clipboard prompt — matching Onlook main’s outside-agent MCP path, not raw LLM APIs.

## Copied paths

| Path | Role |
|---|---|
| `vendor/studio/rail` | Left rail items / help |
| `vendor/studio/canvas` | `CanvasToolbar.tsx` + canvas CSS (reference) |
| `vendor/studio/topbar` | Editor bar controls (reference) |
| `vendor/studio/icons` | Glyph set (reference) |
| `vendor/studio/theme` | Theme tokens (reference) |
| `vendor/studio/i18n` | Full `@studio/i18n` package source |
| `vendor/studio/i18n-locales-{en,zh-CN}` | rail/canvas/topbar/code/sidebar/chat JSON used by our dictionary |
| `vendor/studio/chat` | `ElementChips` / `FrameChips` / `RemovableGlyphButton` (reference) |
| `vendor/studio/chat-ui` | `AttachmentPill` / `InlineElementBubble` (reference) |

## Runtime adaptation (`src/desktop/chat/`)

| File | Upstream idea |
|---|---|
| `AttachmentPill.tsx` | `@studio/chat-ui` AttachmentPill (no Astryx) |
| `ElementChips.tsx` | `renderer/src/chat/ElementChips` |
| `FrameChips.tsx` | `renderer/src/chat/FrameChips` (frame chip) |
| `ComposerChips.tsx` | InlineChipRow / composer drawer strip |
| `ChatPanel.tsx` | `ChatPanelFrame` + composer |
| `InlineElementChat.tsx` | canvas `InlineElementChat` + bubble send/dismiss (ONL-2744) |

Element context: Frame iframe guest picker (adapted from `preload/guest.ts` overlays) → hover/select outlines → `ElementEvidence` → store `elementSelections` → chips + inline chat. Selected elements can be drag-repositioned locally in the iframe; Onlook Desktop itself routes style/structure changes through the agent, not Figma-style DOM handles.

## Explicitly not copied / not mounted

- Electron `main` / `preload` / IPC bridges
- Electron agent-host harness spawn (Claude Agent SDK / Codex app-server)
- Hosted Onlook MCP cloud relay
- Full Astryx ChatComposer / streaming transcript tooling
- GitHub Create PR networking pill

## Prior v1-final vendor

Removed. Browser `v1` / Webflow edit shells are no longer the product UI.
