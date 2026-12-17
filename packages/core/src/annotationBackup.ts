import {
  ANNOTATION_SCHEMA_VERSION,
  migrateAnnotation,
  type AnnotationsFile,
  type ComponentAnnotation,
} from "./annotations.js";

export function serializeAnnotationsFile(
  annotations: Record<string, ComponentAnnotation>,
  exportedAt = new Date().toISOString(),
): AnnotationsFile {
  return {
    schemaVersion: ANNOTATION_SCHEMA_VERSION,
    exportedAt,
    annotations,
  };
}

export function parseAnnotationsFile(raw: unknown): AnnotationsFile | null {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as Record<string, unknown>;
  const annotationsIn = obj.annotations;
  if (!annotationsIn || typeof annotationsIn !== "object") return null;

  const annotations: Record<string, ComponentAnnotation> = {};
  for (const [id, value] of Object.entries(annotationsIn as Record<string, unknown>)) {
    const migrated = migrateAnnotation(value);
    if (migrated) annotations[id] = migrated;
  }

  return {
    schemaVersion: ANNOTATION_SCHEMA_VERSION,
    exportedAt: typeof obj.exportedAt === "string" ? obj.exportedAt : new Date().toISOString(),
    annotations,
  };
}

export function annotationsToJson(file: AnnotationsFile): string {
  return JSON.stringify(file, null, 2) + "\n";
}

export function annotationsFromJson(text: string): AnnotationsFile | null {
  try {
    return parseAnnotationsFile(JSON.parse(text));
  } catch {
    return null;
  }
}
