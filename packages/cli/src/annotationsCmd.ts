import fs from "node:fs";
import path from "node:path";
import {
  annotationsFromJson,
  annotationsToJson,
  parseAnnotationsFile,
  serializeAnnotationsFile,
  type AnnotationsFile,
  type ComponentAnnotation,
} from "frontendengineer-core";

const ANNOTATIONS_FILE = "annotations.json";

export function exportAnnotations(
  cwd: string,
  annotations: Record<string, ComponentAnnotation>,
  outFile = ANNOTATIONS_FILE,
): string {
  const file = serializeAnnotationsFile(annotations);
  const dest = path.join(cwd, outFile);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, annotationsToJson(file), "utf8");
  return dest;
}

export function restoreAnnotations(
  cwd: string,
  inFile = ANNOTATIONS_FILE,
): AnnotationsFile | null {
  const src = path.join(cwd, inFile);
  if (!fs.existsSync(src)) return null;
  const text = fs.readFileSync(src, "utf8");
  const parsed = annotationsFromJson(text);
  if (!parsed) return null;
  return parseAnnotationsFile(parsed) ?? parsed;
}
