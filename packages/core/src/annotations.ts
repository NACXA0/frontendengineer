/**
 * Contract annotations stored on Penpot main-component pluginData.
 * schemaVersion drives migrations; never invalidate old annotations in place.
 */

export const ANNOTATION_NAMESPACE = "frontendengineer";
export const ANNOTATION_SCHEMA_VERSION = 1 as const;

export type AnnotationOrigin = "penpot" | "editor";

export type EditablePropType = "string" | "number" | "boolean" | "enum";

export interface EditablePropDef {
  name: string;
  type: EditablePropType;
  enumValues?: string[];
  /** Current value on the main component. */
  value?: string | number | boolean;
}

export interface SlotBinding {
  /** Shape name must equal `slot:<name>` to bind. */
  name: string;
  shapeId?: string;
  text?: string;
}

export interface ComponentAnnotation {
  schemaVersion: typeof ANNOTATION_SCHEMA_VERSION | number;
  /** Registry version recorded at annotate time (for library drift). */
  registryVersion?: string;
  componentId: string;
  codeTarget: {
    path: string;
    exportName: string;
  };
  slots: SlotBinding[];
  editableProps: EditablePropDef[];
  lockedPaths: string[];
  /** Field version map for last-write-wins sync. */
  fieldVersions?: Record<string, number>;
  updatedAt?: string;
  updatedBy?: AnnotationOrigin;
}

export interface AnnotationsFile {
  schemaVersion: typeof ANNOTATION_SCHEMA_VERSION | number;
  exportedAt: string;
  annotations: Record<string, ComponentAnnotation>;
}

export type FreshnessState =
  | "synced"
  | "design-changed"
  | "code-changed"
  | "pending-adjudication"
  | "orphan"
  | "library-stale";

export type LossSeverity = "ignore" | "suggest-annotate" | "block";

export interface LossReportItem {
  id: string;
  shapeId: string;
  severity: LossSeverity;
  code: string;
  detail: string;
  suggestedComponentId?: string;
}

export interface LossReport {
  generatedAt: string;
  items: LossReportItem[];
  /** Count of suggest-annotate items before any annotation this session. */
  baselineSuggestCount: number;
  currentSuggestCount: number;
}

export type StatusLevel = "info" | "warn" | "block";

export interface StatusMessage {
  level: StatusLevel;
  /** What happened. */
  info: string;
  /** Optional: can continue but with loss/drift. */
  warn?: string;
  /** Optional: cannot write; what to do next. */
  block?: string;
}

type MigrateFn = (raw: Record<string, unknown>) => ComponentAnnotation;

const MIGRATIONS: Record<number, MigrateFn> = {
  // Future: 1 -> 2 migrators land here.
};

/** Migrate a raw pluginData payload to the current schema. */
export function migrateAnnotation(raw: unknown): ComponentAnnotation | null {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as Record<string, unknown>;
  let version = typeof obj.schemaVersion === "number" ? obj.schemaVersion : 0;
  let current: Record<string, unknown> = { ...obj };

  while (version < ANNOTATION_SCHEMA_VERSION) {
    const next = MIGRATIONS[version];
    if (!next) {
      // Unknown older version without migrator: treat as v1 shape if fields present.
      if (typeof current.componentId === "string" && current.codeTarget) {
        current = { ...current, schemaVersion: ANNOTATION_SCHEMA_VERSION };
        version = ANNOTATION_SCHEMA_VERSION;
        break;
      }
      return null;
    }
    const migrated = next(current);
    current = migrated as unknown as Record<string, unknown>;
    version = ANNOTATION_SCHEMA_VERSION;
  }

  return normalizeAnnotation(current);
}

export function normalizeAnnotation(raw: Record<string, unknown>): ComponentAnnotation | null {
  const componentId = typeof raw.componentId === "string" ? raw.componentId : null;
  const codeTarget = raw.codeTarget as { path?: string; exportName?: string } | undefined;
  if (!componentId || !codeTarget?.path || !codeTarget?.exportName) return null;

  return {
    schemaVersion: ANNOTATION_SCHEMA_VERSION,
    registryVersion: typeof raw.registryVersion === "string" ? raw.registryVersion : undefined,
    componentId,
    codeTarget: { path: codeTarget.path, exportName: codeTarget.exportName },
    slots: Array.isArray(raw.slots) ? (raw.slots as SlotBinding[]) : [],
    editableProps: Array.isArray(raw.editableProps)
      ? (raw.editableProps as EditablePropDef[])
      : [],
    lockedPaths: Array.isArray(raw.lockedPaths) ? (raw.lockedPaths as string[]) : [],
    fieldVersions:
      raw.fieldVersions && typeof raw.fieldVersions === "object"
        ? (raw.fieldVersions as Record<string, number>)
        : {},
    updatedAt: typeof raw.updatedAt === "string" ? raw.updatedAt : undefined,
    updatedBy: raw.updatedBy === "penpot" || raw.updatedBy === "editor" ? raw.updatedBy : undefined,
  };
}

export function createAnnotation(
  partial: Omit<ComponentAnnotation, "schemaVersion"> & { schemaVersion?: number },
): ComponentAnnotation {
  return {
    ...partial,
    schemaVersion: ANNOTATION_SCHEMA_VERSION,
    slots: partial.slots ?? [],
    editableProps: partial.editableProps ?? [],
    lockedPaths: partial.lockedPaths ?? [],
    fieldVersions: partial.fieldVersions ?? {},
  };
}

/** Slot child shape name must be exactly `slot:<name>`. */
export function slotShapeName(slotName: string): string {
  return `slot:${slotName}`;
}

export function parseSlotShapeName(name: string | undefined): string | null {
  if (!name?.startsWith("slot:")) return null;
  const rest = name.slice("slot:".length).trim();
  return rest.length > 0 ? rest : null;
}

export function validateEditableProp(
  def: EditablePropDef,
  value: unknown,
): { ok: true; value: string | number | boolean } | { ok: false; reason: string } {
  if (def.type === "string") {
    if (typeof value !== "string") return { ok: false, reason: "expected string" };
    return { ok: true, value };
  }
  if (def.type === "number") {
    if (typeof value !== "number" || Number.isNaN(value)) {
      return { ok: false, reason: "expected number" };
    }
    return { ok: true, value };
  }
  if (def.type === "boolean") {
    if (typeof value !== "boolean") return { ok: false, reason: "expected boolean" };
    return { ok: true, value };
  }
  if (def.type === "enum") {
    if (typeof value !== "string") return { ok: false, reason: "expected enum string" };
    if (!def.enumValues?.includes(value)) {
      return { ok: false, reason: `value not in enum: ${def.enumValues?.join(", ") ?? ""}` };
    }
    return { ok: true, value };
  }
  return { ok: false, reason: "unknown prop type" };
}

/** Escape text for JSX text content / string props (never splice `{`/`<` into expressions). */
export function escapePropString(text: string): string {
  return text
    .replace(/\\/g, "\\\\")
    .replace(/"/g, '\\"')
    .replace(/\n/g, "\\n")
    .replace(/\r/g, "\\r");
}

export function isLibraryStale(
  annotation: ComponentAnnotation,
  currentRegistryVersion: string | undefined,
  knownComponentIds: Set<string>,
  knownPropNames: Set<string>,
): boolean {
  if (annotation.registryVersion && currentRegistryVersion) {
    if (annotation.registryVersion !== currentRegistryVersion) {
      // Version bump alone is not stale; check component/prop existence.
    }
  }
  if (!knownComponentIds.has(annotation.componentId)) return true;
  for (const prop of annotation.editableProps) {
    if (!knownPropNames.has(prop.name)) return true;
  }
  return false;
}
