import type { ProjectConfig, ShapeRecord, SourceMapEntry } from "./types.js";

/** Map picker / registry library id → emit-compatible radix|none. */
export function resolveEmitUiLibrary(id: string | null | undefined): "radix" | "none" | null {
  if (!id || id === "inherit") return null;
  if (id === "none") return "none";
  if (id === "radix" || id === "shadcn") return "radix";
  // Other UI kits: treat as non-radix until dedicated adapters ship.
  return "none";
}

/** Effective UI library for a shape: node override wins over project default. */
export function effectiveUiLibrary(
  config: ProjectConfig,
  record?: Pick<ShapeRecord, "libraryOverride"> | null,
): "radix" | "none" {
  const mapped = resolveEmitUiLibrary(record?.libraryOverride);
  if (mapped === "radix" || mapped === "none") {
    const adapters = config.adapters;
    if (adapters && adapters[mapped] && adapters[mapped]!.enabled === false) {
      return config.uiLibrary;
    }
    return mapped;
  }
  return config.uiLibrary;
}

/** Build vscode:// (also works for Cursor) file deep-link. */
export function vscodeFileUrl(file: string, line: number, workspaceRoot?: string): string {
  const abs =
    file.startsWith("/") || /^[A-Za-z]:[\\/]/.test(file)
      ? file.replace(/\\/g, "/")
      : `${(workspaceRoot ?? "").replace(/\/$/, "")}/${file}`.replace(/\\/g, "/");
  const safeLine = Number.isFinite(line) && line > 0 ? Math.floor(line) : 1;
  return `vscode://file${abs.startsWith("/") ? abs : `/${abs}`}:${safeLine}`;
}

export function sourceMapLookup(
  entries: SourceMapEntry[],
  shapeId: string,
): SourceMapEntry | undefined {
  return entries.find((e) => e.shapeId === shapeId);
}
