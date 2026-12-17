import type { ComponentAnnotation } from "./annotations.js";

export interface RegistrySnapshot {
  version: string;
  componentIds: Set<string>;
  /** componentId -> prop names */
  propsByComponent: Map<string, Set<string>>;
}

export type LibraryDrift =
  | { kind: "ok" }
  | {
      kind: "library-stale";
      /** User-facing: migration needed — never "illegal value". */
      message: string;
      missingComponent?: boolean;
      renamedProps?: string[];
    };

export function detectLibraryDrift(
  annotation: ComponentAnnotation,
  registry: RegistrySnapshot,
): LibraryDrift {
  if (!registry.componentIds.has(annotation.componentId)) {
    return {
      kind: "library-stale",
      missingComponent: true,
      message: `组件库过期：组件「${annotation.componentId}」已不在 Registry ${registry.version} 中，请迁移标注。`,
    };
  }

  const known = registry.propsByComponent.get(annotation.componentId) ?? new Set();
  const renamedProps = annotation.editableProps
    .map((p) => p.name)
    .filter((name) => !known.has(name));

  if (renamedProps.length > 0) {
    return {
      kind: "library-stale",
      renamedProps,
      message: `组件库过期：组件「${annotation.componentId}」的 prop（${renamedProps.join(", ")}）已改名或移除，请迁移标注。`,
    };
  }

  return { kind: "ok" };
}
