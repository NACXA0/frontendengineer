/** Webflow-like color swatches for style color fields. */

export interface ColorSwatch {
  id: string;
  label: string;
  /** CSS color value stored on the node. */
  value: string;
}

export const COLOR_SWATCHES: readonly ColorSwatch[] = [
  { id: "transparent", label: "透明", value: "transparent" },
  { id: "white", label: "白", value: "#ffffff" },
  { id: "gray-50", label: "浅灰", value: "#f8fafc" },
  { id: "gray-200", label: "灰", value: "#e2e8f0" },
  { id: "gray-500", label: "中灰", value: "#64748b" },
  { id: "gray-900", label: "深灰", value: "#0f172a" },
  { id: "black", label: "黑", value: "#000000" },
  { id: "blue", label: "蓝", value: "#146ef5" },
  { id: "indigo", label: "靛", value: "#4f46e5" },
  { id: "violet", label: "紫", value: "#7c3aed" },
  { id: "pink", label: "粉", value: "#db2777" },
  { id: "red", label: "红", value: "#dc2626" },
  { id: "orange", label: "橙", value: "#ea580c" },
  { id: "amber", label: "琥珀", value: "#d97706" },
  { id: "green", label: "绿", value: "#16a34a" },
  { id: "teal", label: "青", value: "#0d9488" },
  { id: "cyan", label: "青蓝", value: "#0891b2" },
] as const;

/** Convert free-form CSS color to #rrggbb when possible for <input type=color>. */
export function toHexColor(css: string | undefined | null): string {
  const raw = (css || "").trim();
  if (!raw || raw === "transparent") return "#000000";
  if (/^#[0-9a-fA-F]{6}$/.test(raw)) return raw.toLowerCase();
  if (/^#[0-9a-fA-F]{3}$/.test(raw)) {
    const r = raw[1]!;
    const g = raw[2]!;
    const b = raw[3]!;
    return `#${r}${r}${g}${g}${b}${b}`.toLowerCase();
  }
  const rgb = raw.match(/^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
  if (rgb) {
    const h = (n: string) => Number(n).toString(16).padStart(2, "0");
    return `#${h(rgb[1]!)}${h(rgb[2]!)}${h(rgb[3]!)}`;
  }
  return "#000000";
}

export function isTransparent(css: string | undefined | null): boolean {
  const v = (css || "").trim().toLowerCase();
  return !v || v === "transparent" || v === "rgba(0, 0, 0, 0)" || v === "rgba(0,0,0,0)";
}
