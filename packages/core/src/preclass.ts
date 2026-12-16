import type { IrNode } from "./types.js";

const DEFAULT_NAMES = /^(Rectangle|Ellipse|Frame|Group|Path|Image)(\s*\d+)?$/i;

export type PreclassHit = {
  shapeId: string;
  classification: string;
  auto: boolean;
  detail: string;
};

/** §8 priority order. Does not write L0 bindings. */
export function preclassify(nodes: IrNode[]): PreclassHit[] {
  const hits: PreclassHit[] = [];
  for (const n of nodes) {
    if (n.name?.startsWith("slot:")) {
      hits.push({ shapeId: n.id, classification: "slot-component", auto: false, detail: "slot prefix" });
      continue;
    }
    if (n.component?.mainId || n.type === "instance") {
      hits.push({ shapeId: n.id, classification: "library-component", auto: false, detail: "component instance" });
      continue;
    }
    const side = Math.min(n.rect.width, n.rect.height);
    const iconSizes = [16, 20, 24, 32];
    if (iconSizes.some((s) => Math.abs(side - s) <= 2) && n.type === "path") {
      hits.push({ shapeId: n.id, classification: "icon", auto: false, detail: "icon size" });
      continue;
    }
    const name = (n.name ?? "").toLowerCase();
    if (!DEFAULT_NAMES.test(n.name ?? "") && /(btn|button|input|switch)/.test(name)) {
      hits.push({ shapeId: n.id, classification: "html-semantic", auto: false, detail: "semantic name" });
      continue;
    }
    if (n.fills?.some((f) => f.kind === "image") && /(img|photo)/.test(name)) {
      hits.push({ shapeId: n.id, classification: "photo", auto: false, detail: "photo" });
      continue;
    }
    if (n.boolOp || n.mask) {
      hits.push({ shapeId: n.id, classification: "decoration", auto: true, detail: "explicit decor" });
      continue;
    }
    hits.push({ shapeId: n.id, classification: "retain-svg", auto: false, detail: "fallback" });
  }
  return hits;
}
