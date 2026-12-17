# Editor seams

This directory — together with `packages/editor/src/` — is the **only** place
where frontendengineer product wiring lives.

## What lives where

| Layer | Location | Responsibility |
|---|---|---|
| **Seams** | `packages/editor/seams/src` | Product wiring: Penpot sync adapters, Sucrase preview wiring, CLI write-back adapters, annotation bridges. Every import of `frontendengineer-core`, Penpot, or another frontendengineer package from editor code must originate here or in `packages/editor/src/`. |
| **Editor core** | `packages/editor/src` | Pure, framework-agnostic editor logic: preview pipeline, sync protocol, freshness, loss report, changeset, metrics, orphan handling, mount point. No vendored UI. |
| **Vendored Onlook** | `packages/editor/vendor` | Frozen one-shot vendor copy of Onlook v1-final (see `VENDORED.md`). Canvas, layers, code-panel, and style-store surfaces live here. |

## Rules

1. **Do NOT add product wiring to `vendor/`.** Vendor files are frozen at tag
   `v1-final`. Security patches for vendored code are owned by this repo and
   must be documented in `VENDORED.md`. Any other change belongs in `seams/`
   or `src/`, not under `vendor/`.
2. **Adapters wrap vendor surfaces.** When the editor needs a vendored canvas
   behavior, write an adapter in `seams/src/` that imports the vendor surface
   and exposes a frontendengineer-shaped API. The rest of the editor imports
   the adapter, never the vendor file directly.
3. **Penpot imports stay in the plugin adapter.** `seams/` may host editor-side
   sync wiring, but Penpot API surface (`penpot.api`, `@penpot/*`) belongs in
   `packages/plugin/src/adapter/` per the architecture gate (A-C2).
4. **Sucrase, registry, CLI write-back, annotations**: all product behavior is
   owned by `seams/src` + `packages/editor/src`. `vendor/` only provides UI
   surfaces and the parser helpers.

## Why

Keeping wiring out of `vendor/` means we can re-vendor Onlook (or swap a
surface) without re-writing product logic. It also keeps the architecture gate
honest: `core` stays Penpot-free, plugin API stays in the adapter, and the
editor's product decisions are reviewable in one place.
