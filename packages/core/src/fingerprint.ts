import { createHash } from "node:crypto";
import type { IrNode } from "./types.js";

function round1(n: number): number {
  return Math.round(n);
}

export function fingerprintNode(node: IrNode, parent?: IrNode): string {
  const rel = parent
    ? {
        x: round1(node.rect.x - parent.rect.x),
        y: round1(node.rect.y - parent.rect.y),
        width: round1(node.rect.width),
        height: round1(node.rect.height),
      }
    : {
        x: round1(node.rect.x),
        y: round1(node.rect.y),
        width: round1(node.rect.width),
        height: round1(node.rect.height),
      };
  const childTypes = node.childrenIds; // types filled by caller via map if needed
  const payload = {
    type: node.type,
    rect: rel,
    childTypes,
    variantProps: node.component?.variantProps ?? null,
    text: node.text ? node.text.runs.map((r) => r.text).join("") : null,
  };
  return (
    "sha256:" +
    createHash("sha256").update(JSON.stringify(payload)).digest("hex")
  );
}

export function fingerprintWithChildTypes(
  node: IrNode,
  childTypes: string[],
  parent?: IrNode,
): string {
  const rel = parent
    ? {
        x: round1(node.rect.x - parent.rect.x),
        y: round1(node.rect.y - parent.rect.y),
        width: round1(node.rect.width),
        height: round1(node.rect.height),
      }
    : {
        x: round1(node.rect.x),
        y: round1(node.rect.y),
        width: round1(node.rect.width),
        height: round1(node.rect.height),
      };
  const payload = {
    type: node.type,
    rect: rel,
    childTypes,
    variantProps: node.component?.variantProps ?? null,
    text: node.text ? node.text.runs.map((r) => r.text).join("") : null,
  };
  return (
    "sha256:" +
    createHash("sha256").update(JSON.stringify(payload)).digest("hex")
  );
}
