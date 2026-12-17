/**
 * Penpot shape-change subscription probe.
 *
 * Runtime verification: Penpot plugin API in this codebase has no documented
 * shape mutation subscription. Until a live host proves otherwise, pull on
 * user submit or「从设计再生」only.
 */
export function hasShapeChangeSubscription(
  penpotGlobal: { on?: unknown; addListener?: unknown; events?: unknown } | null | undefined,
): boolean {
  if (!penpotGlobal) return false;
  // Known patterns — none confirmed in current plugin typings.
  if (typeof penpotGlobal.on === "function") return false;
  if (typeof penpotGlobal.addListener === "function") return false;
  return false;
}

export const SHAPE_CHANGE_STRATEGY = "pull-on-submit-or-regenerate" as const;

export function triggerDebounceMs(): number {
  return 300;
}
