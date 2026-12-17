/**
 * Single-node convert uses the same directory / naming as page export.
 * Matches sample-kit: src/components/ui/<kebab>#<ExportName>
 */
export function codeTargetForComponent(
  componentId: string,
  exportName = componentId,
): { path: string; exportName: string; file: string } {
  const kebab = componentId
    .replace(/([a-z])([A-Z])/g, "$1-$2")
    .replace(/\s+/g, "-")
    .toLowerCase();
  const file = `src/components/ui/${kebab}.tsx`;
  return {
    path: file.replace(/\.tsx$/, ""),
    exportName,
    file,
  };
}

/** Skip convert when shape is already associated (L0). */
export function shouldSkipConvert(associatedIds: Set<string>, shapeId: string): boolean {
  return associatedIds.has(shapeId);
}
