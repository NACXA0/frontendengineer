import type { ArbitratedNode } from "./arbitrate.js";
import {
  escapePropString,
  parseSlotShapeName,
  validateEditableProp,
  type ComponentAnnotation,
} from "./annotations.js";
import { normalizeClassNames } from "./classNames.js";
import { ThemeBuilder, containsColorLiteral } from "./theme.js";
import type {
  AuditReport,
  IrDocument,
  Profile,
  ProjectConfig,
  SourceMapEntry,
  VirtualFile,
} from "./types.js";

export interface EmitOptions {
  /** Annotations keyed by main-component / shape id. */
  annotations?: Record<string, ComponentAnnotation>;
}

/** True when a bare import is a third-party package outside the allowlist. */
function isForbiddenSpecifier(mod: string): boolean {
  if (mod.startsWith(".") || mod.startsWith("/")) return false;
  if (mod === "react" || mod.startsWith("react/")) return false;
  if (mod === "class-variance-authority") return false;
  if (mod.startsWith("@radix-ui/")) return false;
  if (mod === "lucide-react" || mod === "@remixicon/react") return false;
  // Project alias paths like ui/Button — not npm scopes
  if (!mod.startsWith("@") && mod.includes("/")) return false;
  return true;
}

export interface EmitResult {
  files: VirtualFile[];
  sourceMap: SourceMapEntry[];
  auditPart: Partial<AuditReport>;
  ok: boolean;
  error?: string;
}

function escapeJsx(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\{/g, "&#123;")
    .replace(/\}/g, "&#125;");
}

function pascal(name: string | undefined, fallback: string): string {
  const base = (name ?? fallback).replace(/[^a-zA-Z0-9]+/g, " ");
  const parts = base.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return fallback;
  return parts.map((p) => p[0]!.toUpperCase() + p.slice(1)).join("");
}

function layoutClasses(
  node: ArbitratedNode,
  theme: ThemeBuilder,
  profile: Profile,
  outOfScale: AuditReport["outOfScale"],
): string[] {
  const cls: string[] = [];
  const layout = node.layout;
  if (!layout) return cls;

  if (layout.type === "flex" || (node.level === "L2" && node.proposal === "flex")) {
    cls.push("flex");
    const dir = layout.direction ?? "row";
    if (dir === "row") cls.push("flex-row");
    else if (dir === "column") cls.push("flex-col");
    else if (dir === "row-reverse") cls.push("flex-row-reverse");
    else if (dir === "column-reverse") cls.push("flex-col-reverse");
    if (layout.wrap) cls.push("flex-wrap");
    if (layout.gap?.row != null || layout.gap?.column != null) {
      const g = layout.gap.row ?? layout.gap.column ?? 0;
      const snapped = theme.snapSpacing(g, profile);
      if (snapped.outOfScale) outOfScale.push({ shapeId: node.id, prop: "gap", value: g });
      cls.push(`gap-${snapped.classValue}`);
    }
    if (layout.alignItems) cls.push(`items-${mapAlign(layout.alignItems)}`);
    if (layout.justifyContent) cls.push(`justify-${mapJustify(layout.justifyContent)}`);
  } else if (layout.type === "grid") {
    cls.push("grid");
    const cols = layout.tracks?.columns;
    if (cols && cols.every((c) => c === "1fr")) cls.push(`grid-cols-${cols.length}`);
    else if (cols) cls.push(`grid-cols-[${cols.join("_")}]`);
  } else if (layout.type === "absolute" || node.proposal === "absolute" || node.level === "L3") {
    cls.push("absolute");
  }

  if (layout.padding) {
    const { top, right, bottom, left } = layout.padding;
    if (top === right && right === bottom && bottom === left) {
      const s = theme.snapSpacing(top, profile);
      if (s.outOfScale) outOfScale.push({ shapeId: node.id, prop: "padding", value: top });
      cls.push(`p-${s.classValue}`);
    } else {
      cls.push(`pt-[${top}px]`, `pr-[${right}px]`, `pb-[${bottom}px]`, `pl-[${left}px]`);
    }
  }

  if (node.sizing?.width?.mode === "fill") cls.push("flex-1", "min-w-0");
  if (node.sizing?.width?.mode === "hug") cls.push("w-fit");
  if (node.sizing?.width?.mode === "fix" && node.sizing.width.value != null) {
    cls.push(`w-[${Math.round(node.sizing.width.value)}px]`);
  }
  if (node.sizing?.height?.mode === "fill") cls.push("flex-1", "min-h-0");
  if (node.sizing?.height?.mode === "hug") cls.push("h-fit");
  if (node.sizing?.height?.mode === "fix" && node.sizing.height.value != null) {
    cls.push(`h-[${Math.round(node.sizing.height.value)}px]`);
  }

  if (node.overflow === "hidden") cls.push("overflow-hidden");
  if (node.overflow === "scroll" || node.overflow === "auto") cls.push("overflow-auto");

  if (node.breakpoint === "hidden") cls.push("max-[375px]:hidden");
  if (node.breakpoint === "wrap") cls.push("max-[640px]:flex-wrap");
  if (node.breakpoint === "stack") cls.push("max-[640px]:flex-col");
  if (node.breakpoint === "stretch") cls.push("max-[640px]:w-full");

  return cls;
}

function mapAlign(v: string): string {
  if (v === "start" || v === "flex-start") return "start";
  if (v === "end" || v === "flex-end") return "end";
  if (v === "center") return "center";
  if (v === "stretch") return "stretch";
  return "start";
}

function mapJustify(v: string): string {
  if (v.includes("space-between")) return "between";
  if (v.includes("space-around")) return "around";
  if (v.includes("space-evenly")) return "evenly";
  return mapAlign(v);
}

function annotationFor(
  node: ArbitratedNode,
  annotations: Record<string, ComponentAnnotation> | undefined,
): ComponentAnnotation | undefined {
  if (!annotations) return undefined;
  if (annotations[node.id]) return annotations[node.id];
  const fromNode = node.annotation as ComponentAnnotation | undefined;
  if (fromNode?.componentId) return fromNode;
  return undefined;
}

function emitAnnotatedComponent(
  node: ArbitratedNode,
  byId: Map<string, ArbitratedNode>,
  binding: { path: string; exportName: string },
  ann: ComponentAnnotation | undefined,
  lines: string[],
  sourceMap: SourceMapEntry[],
  file: string,
  imports: Map<string, string>,
): void {
  imports.set(binding.exportName, binding.path);
  const isInstance = !!node.component?.isInstance;
  const isMap = node.annotation?.mapExpand === true;
  const readonly = isInstance || isMap;

  const attrs: string[] = [`data-fe-id={${JSON.stringify(node.id)}}`];
  if (readonly) attrs.push(`data-fe-readonly="true"`);

  if (ann) {
    for (const slot of ann.slots) {
      let text = slot.text ?? "";
      if (slot.shapeId) {
        const child = byId.get(slot.shapeId);
        if (child?.text?.runs?.length) {
          text = child.text.runs.map((r) => r.text).join("");
        }
      } else {
        for (const cid of node.childrenIds) {
          const child = byId.get(cid);
          const slotName = parseSlotShapeName(child?.name);
          if (slotName === slot.name && child?.text?.runs?.length) {
            text = child.text.runs.map((r) => r.text).join("");
            break;
          }
        }
      }
      attrs.push(`${slot.name}="${escapePropString(text)}"`);
    }
    for (const prop of ann.editableProps) {
      const checked = validateEditableProp(prop, prop.value ?? "");
      if (!checked.ok) continue;
      if (prop.type === "boolean") {
        if (checked.value === true) attrs.push(`${prop.name}`);
        else attrs.push(`${prop.name}={false}`);
      } else if (prop.type === "number") {
        attrs.push(`${prop.name}={${checked.value}}`);
      } else {
        attrs.push(`${prop.name}="${escapePropString(String(checked.value))}"`);
      }
    }
  }

  // Three-zone human-only comments (locked / editable / slot) — not identity or source maps.
  lines.push(
    `      {/* @frontendengineer: locked shapeId=${node.id} level=L0 immutable basis */}`,
  );
  if (ann) {
    for (const prop of ann.editableProps) {
      lines.push(`      {/* @frontendengineer: editable prop=${prop.name} */}`);
    }
    for (const slot of ann.slots) {
      lines.push(`      {/* @frontendengineer: slot name=${slot.name} */}`);
    }
  }
  const startLine = lines.length + 1;
  lines.push(`      <${binding.exportName} ${attrs.join(" ")} />`);
  sourceMap.push({
    file,
    shapeId: node.id,
    start: { line: startLine, column: 6 },
    end: { line: startLine, column: 40 },
  });
}

function emitNode(
  node: ArbitratedNode,
  byId: Map<string, ArbitratedNode>,
  theme: ThemeBuilder,
  profile: Profile,
  config: ProjectConfig,
  lines: string[],
  sourceMap: SourceMapEntry[],
  file: string,
  outOfScale: AuditReport["outOfScale"],
  losses: AuditReport["losses"],
  depth: number,
  annotations: Record<string, ComponentAnnotation> | undefined,
  imports: Map<string, string>,
): void {
  if (node.hidden || node.opacity === 0) {
    losses.push({ code: "hidden", shapeId: node.id, detail: "node not rendered" });
    return;
  }

  const binding = (node as ArbitratedNode & { codeBinding?: { path: string; exportName: string } })
    .codeBinding;
  if (node.level === "L0" && binding) {
    emitAnnotatedComponent(
      node,
      byId,
      binding,
      annotationFor(node, annotations),
      lines,
      sourceMap,
      file,
      imports,
    );
    return;
  }

  if (node.level === "L4" || node.boolOp || node.mask) {
    const startLine = lines.length + 1;
    const svg = node.svgMarkup ?? `<svg xmlns="http://www.w3.org/2000/svg" width="${Math.round(node.rect.width)}" height="${Math.round(node.rect.height)}" data-shape="${node.id}" />`;
    lines.push(
      `      {/* @frontendengineer: locked shapeId=${node.id} level=L4 loss=svg immutable basis */}`,
    );
    lines.push(
      `      <div data-fe-id={${JSON.stringify(node.id)}} dangerouslySetInnerHTML={{ __html: ${JSON.stringify(svg)} }} />`,
    );
    losses.push({ code: "l4-svg", shapeId: node.id, detail: "decorative preserved as SVG" });
    sourceMap.push({
      file,
      shapeId: node.id,
      start: { line: startLine + 1, column: 6 },
      end: { line: startLine + 1, column: 80 },
    });
    return;
  }

  const cls = layoutClasses(node, theme, profile, outOfScale);
  if (node.level === "L3" || node.auditCodes.includes("inference-deferred")) {
    cls.push("absolute");
    const parent = [...byId.values()].find((p) => p.childrenIds.includes(node.id));
    const left = parent ? node.rect.x - parent.rect.x : node.rect.x;
    const top = parent ? node.rect.y - parent.rect.y : node.rect.y;
    cls.push(`left-[${Math.round(left)}px]`, `top-[${Math.round(top)}px]`);
  }

  const fill = node.fills?.[0];
  if (fill?.kind === "solid") {
    const varName = theme.ensureColor(fill, "bg");
    if (varName) cls.push(`bg-[var(--${varName})]`);
  } else if (fill?.kind === "gradient") {
    const g = theme.ensureColor(fill, "grad");
    if (g?.startsWith("linear")) cls.push(`bg-[${g.replace(/\s+/g, "_")}]`);
  } else if (fill?.kind === "image" && fill.imageUrl) {
    /* handled as img below */
  }

  if (node.cornerRadius != null) {
    const s = theme.snapSpacing(node.cornerRadius, profile);
    cls.push(s.outOfScale ? `rounded-[${Math.round(node.cornerRadius)}px]` : `rounded-${s.classValue}`);
  }

  if (node.type === "text" && node.text) {
    const startLine = lines.length + 1;
    const align = node.text.align ? `text-${node.text.align}` : "";
    const runs = node.text.runs
      .map((r) => {
        const color = r.colorToken
          ? theme.ensureColor({ kind: "solid", token: r.colorToken, color: r.color }, "text")
          : r.color
            ? theme.ensureColor({ kind: "solid", color: r.color }, "text")
            : null;
        const colorCls = color ? `text-[var(--${color})]` : "";
        return `<span className="${colorCls}">${escapeJsx(r.text)}</span>`;
      })
      .join("");
    const className = normalizeClassNames([align, ...cls].filter(Boolean));
    lines.push(
      `      {/* @frontendengineer: locked shapeId=${node.id} immutable basis */}`,
    );
    lines.push(`      {/* @frontendengineer: slot name=text */}`);
    lines.push(
      `      <p data-fe-id={${JSON.stringify(node.id)}} className={${JSON.stringify(className)}}>${runs}</p>`,
    );
    sourceMap.push({
      file,
      shapeId: node.id,
      start: { line: startLine + 1, column: 6 },
      end: { line: startLine + 1, column: 20 },
    });
    return;
  }

  if (node.type === "image" || fill?.kind === "image") {
    const url = fill?.imageUrl ?? node.resourceId ?? "";
    const startLine = lines.length + 1;
    const className = normalizeClassNames(cls);
    lines.push(
      `      {/* @frontendengineer: locked shapeId=${node.id} immutable basis */}`,
    );
    lines.push(`      {/* @frontendengineer: slot name=src */}`);
    lines.push(
      `      <img data-fe-id={${JSON.stringify(node.id)}} src=${JSON.stringify(url)} alt="" className={${JSON.stringify(className)}} />`,
    );
    sourceMap.push({
      file,
      shapeId: node.id,
      start: { line: startLine + 1, column: 6 },
      end: { line: startLine + 1, column: 40 },
    });
    return;
  }

  const tag = "div";
  const startLine = lines.length + 1;
  const className = normalizeClassNames(cls);
  const unannotated =
    !annotationFor(node, annotations) && node.level !== "L0"
      ? ` data-fe-unannotated="true"`
      : "";
  lines.push(
    `      {/* @frontendengineer: locked shapeId=${node.id} level=${node.level ?? "?"} immutable basis */}`,
  );
  lines.push(
    `      <${tag} data-fe-id={${JSON.stringify(node.id)}}${unannotated} className={${JSON.stringify(className)}}>`,
  );
  sourceMap.push({
    file,
    shapeId: node.id,
    start: { line: startLine + 1, column: 6 },
    end: { line: startLine + 1, column: 40 },
  });

  for (const cid of node.childrenIds) {
    const child = byId.get(cid);
    if (child) {
      emitNode(
        child,
        byId,
        theme,
        profile,
        config,
        lines,
        sourceMap,
        file,
        outOfScale,
        losses,
        depth + 1,
        annotations,
        imports,
      );
    }
  }
  lines.push(`      </${tag}>`);
  void config;
}

export function emitPage(
  doc: IrDocument,
  nodes: ArbitratedNode[],
  profile: Profile,
  config: ProjectConfig,
  options: EmitOptions = {},
): EmitResult {
  if (config.uiLibrary !== "radix" && config.uiLibrary !== "none") {
    return { files: [], sourceMap: [], auditPart: {}, ok: false, error: "unknown-adapter" };
  }
  if (config.iconLibrary !== "lucide" && config.iconLibrary !== "remix") {
    return { files: [], sourceMap: [], auditPart: {}, ok: false, error: "unknown-adapter" };
  }

  const theme = new ThemeBuilder();
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const roots = nodes.filter((n) => !nodes.some((p) => p.childrenIds.includes(n.id)));
  const componentName = pascal(doc.pageId, "Page");
  const file = `${config.aliases.components}/${componentName}.tsx`;
  const lines: string[] = [];
  const sourceMap: SourceMapEntry[] = [];
  const outOfScale: AuditReport["outOfScale"] = [];
  const losses: AuditReport["losses"] = [];
  const imports = new Map<string, string>();

  lines.push(`/* @frontendengineer: pageId=${doc.pageId} */`);
  // Imports injected after collection
  const importAnchor = lines.length;
  lines.push(`export function ${componentName}() {`);
  lines.push(`  return (`);
  lines.push(`    <div className="relative" data-page={${JSON.stringify(doc.pageId)}}>`);

  for (const root of roots) {
    emitNode(
      root,
      byId,
      theme,
      profile,
      config,
      lines,
      sourceMap,
      file,
      outOfScale,
      losses,
      0,
      options.annotations,
      imports,
    );
  }

  lines.push(`    </div>`);
  lines.push(`  );`);
  lines.push(`}`);
  lines.push(``);

  if (imports.size > 0) {
    const importLines = [...imports.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([name, path]) => {
        const spec = path.endsWith(".tsx") || path.endsWith(".ts") ? path.replace(/\.(tsx|ts)$/, "") : path;
        return `import { ${name} } from ${JSON.stringify(spec)};`;
      });
    lines.splice(importAnchor, 0, ...importLines, ``);
  }

  const tsx = lines.join("\n");
  {
    const re = /from\s+["']([^"']+)["']/g;
    let m: RegExpExecArray | null;
    while ((m = re.exec(tsx))) {
      if (isForbiddenSpecifier(m[1]!)) {
        return {
          files: [],
          sourceMap: [],
          auditPart: {},
          ok: false,
          error: "forbidden-import",
        };
      }
    }
  }

  if (containsColorLiteral(tsx)) {
    // Should not happen for solid fills; treat as failure for gate §23.5
    return {
      files: [],
      sourceMap: [],
      auditPart: { losses: [{ code: "color-literal", detail: "hex/rgb/hsl in tsx" }] },
      ok: false,
      error: "color-literal",
    };
  }

  const themeFile: VirtualFile = {
    path: `${config.aliases.components}/theme.css`,
    content: theme.toCss(),
  };

  return {
    files: [
      { path: file, content: tsx },
      themeFile,
    ],
    sourceMap,
    auditPart: { outOfScale, losses },
    ok: true,
  };
}

export function validateImports(content: string, config: ProjectConfig): boolean {
  const allowed = new Set([
    "react",
    "class-variance-authority",
  ]);
  if (config.uiLibrary === "radix") {
    allowed.add("@radix-ui/react-tabs");
    allowed.add("@radix-ui/react-label");
  }
  if (config.iconLibrary === "lucide") allowed.add("lucide-react");
  if (config.iconLibrary === "remix") allowed.add("@remixicon/react");

  const re = /from\s+["']([^"']+)["']/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(content))) {
    const mod = m[1]!;
    if (mod.startsWith(".") || mod.startsWith("/")) continue;
    const base = mod.startsWith("@")
      ? mod.split("/").slice(0, 2).join("/")
      : mod.split("/")[0]!;
    if (!allowed.has(base) && !allowed.has(mod) && !mod.startsWith("@radix-ui/")) {
      if (config.uiLibrary === "none" && mod.startsWith("@radix-ui/")) return false;
      if (!mod.startsWith("@radix-ui/")) return false;
    }
  }
  return true;
}
