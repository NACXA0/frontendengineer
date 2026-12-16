export type LibraryDetect =
  | { status: "match" }
  | { status: "foreign"; library: string }
  | { status: "unmatched"; component: string };

export function detectLibrary(
  canvasHint: string | null,
  uiLibrary: "radix" | "none",
): LibraryDetect {
  if (!canvasHint) return { status: "match" };
  if (canvasHint === "shadcn" && uiLibrary === "radix") return { status: "match" };
  if (canvasHint === "radix" && uiLibrary === "radix") return { status: "match" };
  if (canvasHint === "material" || canvasHint === "ant") {
    return { status: "foreign", library: canvasHint };
  }
  return { status: "unmatched", component: canvasHint };
}

export function convertIcon(
  fromLib: "lucide" | "remix",
  toLib: "lucide" | "remix",
  name: string,
  mapping: Record<string, string>,
): { ok: true; name: string } | { ok: false; reason: "no-mapping" } {
  void fromLib;
  void toLib;
  if (!(name in mapping)) return { ok: false, reason: "no-mapping" };
  return { ok: true, name: mapping[name]! };
}

/** Detection must never mutate config.uiLibrary. */
export function applyDetectionImmutable(
  config: { uiLibrary: "radix" | "none" },
  _result: LibraryDetect,
): { uiLibrary: "radix" | "none" } {
  return { uiLibrary: config.uiLibrary };
}
