/**
 * Contract annotations stored on Penpot main-component pluginData.
 * schemaVersion drives migrations; never invalidate old annotations in place.
 */
export declare const ANNOTATION_NAMESPACE = "frontendengineer";
export declare const ANNOTATION_SCHEMA_VERSION: 1;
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
export type FreshnessState = "synced" | "design-changed" | "code-changed" | "pending-adjudication" | "orphan" | "library-stale";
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
/** Migrate a raw pluginData payload to the current schema. */
export declare function migrateAnnotation(raw: unknown): ComponentAnnotation | null;
export declare function normalizeAnnotation(raw: Record<string, unknown>): ComponentAnnotation | null;
export declare function createAnnotation(partial: Omit<ComponentAnnotation, "schemaVersion"> & {
    schemaVersion?: number;
}): ComponentAnnotation;
/** Slot child shape name must be exactly `slot:<name>`. */
export declare function slotShapeName(slotName: string): string;
export declare function parseSlotShapeName(name: string | undefined): string | null;
export declare function validateEditableProp(def: EditablePropDef, value: unknown): {
    ok: true;
    value: string | number | boolean;
} | {
    ok: false;
    reason: string;
};
/** Escape text for JSX text content / string props (never splice `{`/`<` into expressions). */
export declare function escapePropString(text: string): string;
export declare function isLibraryStale(annotation: ComponentAnnotation, currentRegistryVersion: string | undefined, knownComponentIds: Set<string>, knownPropNames: Set<string>): boolean;
