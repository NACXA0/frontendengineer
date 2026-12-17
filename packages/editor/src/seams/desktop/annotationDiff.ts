/**
 * Browser-safe copy of core annotationBackupDiff (avoids node:crypto via core index).
 * Keep in sync with packages/core/src/annotationBackupDiff.ts.
 */

export type RestoreSide = "backup" | "pluginData";

export interface AnnotationLite {
  schemaVersion: number;
  componentId: string;
  codeTarget: { path: string; exportName: string };
  slots: { name: string; shapeId?: string; text?: string }[];
  editableProps: { name: string; type: string; value?: string | number | boolean }[];
  lockedPaths: string[];
  fieldVersions?: Record<string, number>;
  updatedAt?: string;
}

export interface AnnotationsFileLite {
  schemaVersion: number;
  exportedAt: string;
  annotations: Record<string, AnnotationLite>;
}

export interface AnnotationMismatch {
  shapeId: string;
  backup: AnnotationLite | null;
  pluginData: AnnotationLite | null;
  newer: RestoreSide | "equal" | "unknown";
}

function maxFieldVersion(ann: AnnotationLite): number {
  if (!ann.fieldVersions) return 0;
  return Math.max(0, ...Object.values(ann.fieldVersions));
}

export function compareAnnotationVersions(
  a: AnnotationLite | null,
  b: AnnotationLite | null,
): "a" | "b" | "equal" | "unknown" {
  if (!a && !b) return "equal";
  if (!a) return "b";
  if (!b) return "a";
  if (a.schemaVersion !== b.schemaVersion) {
    return a.schemaVersion > b.schemaVersion ? "a" : "b";
  }
  const aMax = maxFieldVersion(a);
  const bMax = maxFieldVersion(b);
  if (aMax !== bMax) return aMax > bMax ? "a" : "b";
  if (a.updatedAt && b.updatedAt && a.updatedAt !== b.updatedAt) {
    return a.updatedAt > b.updatedAt ? "a" : "b";
  }
  if (JSON.stringify(a) === JSON.stringify(b)) return "equal";
  return "unknown";
}

export function diffAnnotationStores(
  backup: AnnotationsFileLite | null,
  pluginDataById: Record<string, AnnotationLite | null>,
): AnnotationMismatch[] {
  const ids = new Set<string>([
    ...Object.keys(backup?.annotations ?? {}),
    ...Object.keys(pluginDataById),
  ]);
  const out: AnnotationMismatch[] = [];
  for (const shapeId of ids) {
    const bak = backup?.annotations[shapeId] ?? null;
    const live = pluginDataById[shapeId] ?? null;
    const cmp = compareAnnotationVersions(bak, live);
    if (cmp === "equal") continue;
    out.push({
      shapeId,
      backup: bak,
      pluginData: live,
      newer: cmp === "a" ? "backup" : cmp === "b" ? "pluginData" : "unknown",
    });
  }
  return out;
}
