/** Product-facing desktop state shared by rail panels, top bar, and sync. */

export type ConnectionState =
  | "connected"
  | "offline-zip"
  | "exporting"
  | "plugin-closed";

export type FreshnessGlyph = "synced" | "behind" | "pending" | "orphan" | "library-stale";

export type RenderRoot =
  | { kind: "page"; id: string }
  | { kind: "main"; id: string }
  | { kind: "instance"; id: string; mainId?: string };

export interface OutlineRow {
  id: string;
  tag: string;
  label: string;
  depth: number;
  kind: "node" | "instance" | "map-instance";
  mainId?: string;
}

export interface RegisteredComponent {
  id: string;
  name: string;
  codePath: string;
  needsAnnotate?: boolean;
}

export interface ChangesetEntry {
  id: string;
  kind: "export" | "annotate" | "associate" | "register" | "import" | "agent" | "undo";
  summary: string;
  paths: string[];
  at: number;
}

export interface UndoSyncEntry {
  id: string;
  origin: "editor" | "penpot" | "undo";
  pushed: boolean;
  shapeId: string;
  field: string;
  previousValue: unknown;
  nextValue: unknown;
  contractField: boolean;
}

export interface CodeHighlightRange {
  path: string;
  startLine: number;
  endLine: number;
}

export interface SelectionZoneState {
  editableProps: { name: string; value: string; type: string }[];
  slots: { name: string; text: string }[];
  lockedPaths: string[];
  layout: Record<string, string>;
  readonly: boolean;
  readonlyReason?: "main" | "map-instance" | "unannotated";
}

export interface TemplatePickerState {
  shapeId: string;
  open: boolean;
}

export interface DesignVariable {
  id: string;
  name: string;
  value: string;
  kind: "color" | "font" | "radius" | "space";
}

export interface ClassSelector {
  id: string;
  name: string;
  count: number;
}

export interface AssetItem {
  id: string;
  name: string;
  kind: "image" | "svg" | "font";
}

export interface AdapterChip {
  id: string;
  label: string;
  enabled: boolean;
}

/** Typical widths shown in the custom/typical menu (Webflow-like). */
export const VIEWPORT_TYPICAL = [
  320, 375, 390, 414, 478, 767, 768, 991, 1024, 1280, 1440, 1920,
] as const;

/** Legacy flat list — kept for callers that only need widths. */
export const VIEWPORT_OPTIONS = VIEWPORT_TYPICAL;

export type ViewportPresetId =
  | "desktop"
  | "tablet"
  | "mobile-landscape"
  | "mobile-portrait";

/** Webflow-style device presets: Desktop / Tablet / Mobile landscape / Mobile portrait. */
export const VIEWPORT_PRESETS: readonly {
  id: ViewportPresetId;
  width: number;
  height: number;
  labelKey: string;
}[] = [
  { id: "desktop", width: 1440, height: 900, labelKey: "topbar.viewport.desktop" },
  { id: "tablet", width: 991, height: 768, labelKey: "topbar.viewport.tablet" },
  {
    id: "mobile-landscape",
    width: 767,
    height: 414,
    labelKey: "topbar.viewport.mobileLandscape",
  },
  {
    id: "mobile-portrait",
    width: 390,
    height: 844,
    labelKey: "topbar.viewport.mobilePortrait",
  },
] as const;

export function presetForWidth(width: number): ViewportPresetId | "custom" {
  const hit = VIEWPORT_PRESETS.find((p) => p.width === width);
  return hit?.id ?? "custom";
}
