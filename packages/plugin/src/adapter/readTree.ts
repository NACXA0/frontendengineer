import type { IrDocument, IrNode } from "frontendengineer-core";

/** Only module allowed to talk to Penpot shape APIs (A-C2). */
export interface PenpotShapeLike {
  id: string;
  name?: string;
  type?: string;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation?: number;
  hidden?: boolean;
  opacity?: number;
  children?: PenpotShapeLike[];
  layout?: string;
  layoutFlexDir?: string;
  layoutGap?: { rowGap?: number; columnGap?: number };
  layoutPadding?: { p1?: number; p2?: number; p3?: number; p4?: number };
  fills?: Array<{ fillColor?: string; fillColorToken?: string }>;
  content?: unknown;
}

export function shapesToIr(
  pageId: string,
  shapes: PenpotShapeLike[],
  viewportWidth = 1440,
): IrDocument {
  const nodes: IrNode[] = [];

  function walk(shape: PenpotShapeLike): void {
    const children = shape.children ?? [];
    const childIds = children.map((c) => c.id);
    const layoutType =
      shape.layout === "flex" || shape.layout === "grid"
        ? (shape.layout as "flex" | "grid")
        : "none";

    const node: IrNode = {
      id: shape.id,
      type: mapType(shape.type),
      name: shape.name,
      rect: {
        x: shape.x,
        y: shape.y,
        width: shape.width,
        height: shape.height,
      },
      rotation: shape.rotation ?? 0,
      hidden: shape.hidden,
      opacity: shape.opacity,
      childrenIds: childIds,
      layout:
        layoutType === "none"
          ? undefined
          : {
              type: layoutType,
              direction: mapDir(shape.layoutFlexDir),
              gap: {
                row: shape.layoutGap?.rowGap,
                column: shape.layoutGap?.columnGap,
              },
              padding: shape.layoutPadding
                ? {
                    top: shape.layoutPadding.p1 ?? 0,
                    right: shape.layoutPadding.p2 ?? 0,
                    bottom: shape.layoutPadding.p3 ?? 0,
                    left: shape.layoutPadding.p4 ?? 0,
                  }
                : undefined,
            },
      fills: shape.fills?.map((f) => ({
        kind: "solid" as const,
        color: f.fillColor,
        token: f.fillColorToken,
      })),
    };
    nodes.push(node);
    for (const c of children) walk(c);
  }

  for (const s of shapes) walk(s);

  return {
    schemaVersion: 1,
    pageId,
    viewport: { width: viewportWidth, dpr: 2 },
    nodes,
  };
}

function mapType(t?: string): IrNode["type"] {
  if (t === "text") return "text";
  if (t === "image") return "image";
  if (t === "path") return "path";
  if (t === "group") return "group";
  if (t === "component") return "component";
  if (t === "instance") return "instance";
  return "frame";
}

function mapDir(
  d?: string,
): "row" | "column" | "row-reverse" | "column-reverse" | undefined {
  if (!d) return undefined;
  if (d.includes("column") && d.includes("reverse")) return "column-reverse";
  if (d.includes("row") && d.includes("reverse")) return "row-reverse";
  if (d.includes("column")) return "column";
  return "row";
}
