/** Reverse channel sandbox — no allow-same-origin; no model calls in plugin. */
export function sandboxIframeAttrs(): Record<string, string> {
  return {
    sandbox: "allow-scripts",
    // intentionally omit allow-same-origin
    referrerpolicy: "no-referrer",
  };
}

export function mayUseForeignObject(): boolean {
  return false;
}

export function snapshotEditableLabel(): "snapshot-readonly" {
  return "snapshot-readonly";
}

export type PromoteState = "sandboxReady" | "shapesReady" | "promoteConfirm";

export function nextPromote(state: PromoteState, confirmed: boolean): PromoteState | "done" {
  if (state === "sandboxReady") return "shapesReady";
  if (state === "shapesReady") return "promoteConfirm";
  if (state === "promoteConfirm" && confirmed) return "done";
  return "promoteConfirm";
}
