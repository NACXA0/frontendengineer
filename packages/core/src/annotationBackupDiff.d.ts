/**
 * Bidirectional restore when annotations.json and pluginData disagree.
 * Never silently prefer backup over newer cloud pluginData.
 */
import type { AnnotationsFile, ComponentAnnotation } from "./annotations.js";
export type RestoreSide = "backup" | "pluginData";
export interface AnnotationMismatch {
    shapeId: string;
    backup: ComponentAnnotation | null;
    pluginData: ComponentAnnotation | null;
    /** Which side looks newer by schemaVersion then fieldVersions / updatedAt. */
    newer: RestoreSide | "equal" | "unknown";
}
export declare function compareAnnotationVersions(a: ComponentAnnotation | null, b: ComponentAnnotation | null): "a" | "b" | "equal" | "unknown";
export declare function diffAnnotationStores(backup: AnnotationsFile | null, pluginDataById: Record<string, ComponentAnnotation | null>): AnnotationMismatch[];
export declare function pickRestoreSide(mismatch: AnnotationMismatch, userChoice: RestoreSide): ComponentAnnotation | null;
