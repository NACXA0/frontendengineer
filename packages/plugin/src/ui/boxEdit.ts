/**
 * Webflow / WeChat DevTools-style box editing.
 * Layout patches sync to Penpot; source jump uses vscode:// (no Monaco).
 * Edit chrome uses Radix Themes + interact.js (handles) when available.
 */

import {
  defaultTagForLabel,
  type CustomAttr,
  type EventBinding,
  type HtmlTag,
} from "./htmlCatalog.js";
import { buildNodeSource } from "./nodeSource.js";

export interface BoxPadding {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export interface BoxNode {
  id: string;
  label?: string;
  /** HTML element type (Webflow-like). */
  tag?: HtmlTag;
  x: number;
  y: number;
  width: number;
  height: number;
  padding?: BoxPadding;
  margin?: BoxPadding;
  display?: "block" | "flex" | "grid" | "none";
  direction?: "row" | "column";
  gap?: number;
  overflow?: "visible" | "hidden" | "scroll" | "auto" | "clip";
  /** CSS box-sizing */
  boxSizing?: "border-box" | "content-box";
  /** Length units for style fields (Webflow-like). */
  units?: Partial<
    Record<
      | "width"
      | "height"
      | "minWidth"
      | "maxWidth"
      | "minHeight"
      | "maxHeight"
      | "gap"
      | "fontSize"
      | "borderWidth"
      | "borderRadius"
      | "x"
      | "y",
      "px" | "%" | "em" | "rem" | "vw" | "vh" | "auto"
    >
  >;
  position?: "static" | "relative" | "absolute" | "fixed" | "sticky";
  /** CSS inset offsets (Webflow Position); empty/undefined = auto */
  insetT?: number | "";
  insetR?: number | "";
  insetB?: number | "";
  insetL?: number | "";
  zIndex?: number;
  fontSize?: number;
  fontWeight?: string;
  textAlign?: "left" | "center" | "right" | "justify";
  color?: string;
  background?: string;
  borderRadius?: number;
  borderWidth?: number;
  borderColor?: string;
  opacity?: number;
  visibility?: "visible" | "hidden";
  children?: BoxNode[];
  sourceFile?: string;
  sourceLine?: number;
  bindingName?: string;
  /** UI library id (see uiLibraries.ts); null/undefined = inherit. */
  libraryOverride?: string | null;
  /** Settings panel (Webflow Settings) */
  elementId?: string;
  className?: string;
  href?: string;
  target?: string;
  src?: string;
  alt?: string;
  inputType?: string;
  placeholder?: string;
  nameAttr?: string;
  valueAttr?: string;
  textContent?: string;
  customAttrs?: CustomAttr[];
  events?: EventBinding[];
  /** Reserved: backend API connection (Webflow-like data binding stub). */
  apiMode?: "off" | "mock" | "live";
  apiUrl?: string;
  apiMethod?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  apiMockBody?: string;
  /** Advanced: keep node in HTML when visibility=hidden. */
  keepInHtml?: boolean;
  /** Adapter-driven prop values (Settings + @fe prop). */
  adapterProps?: Record<string, string>;
  /** Page-level interaction triggers (page load). */
  pageEvents?: EventBinding[];
  /** Border style for Radix segmented control. */
  borderStyle?: "solid" | "dashed" | "dotted" | "none";
  lineHeight?: number | string;
  letterSpacing?: number | string;
  textDecoration?: "none" | "underline" | "line-through";
  alignItems?: string;
  justifyContent?: string;
  minWidth?: number | "";
  maxWidth?: number | "";
  minHeight?: number | "";
  maxHeight?: number | "";
}

export interface BoxPatch {
  nodeId: string;
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  padding?: BoxPadding;
  margin?: BoxPadding;
  display?: "block" | "flex" | "grid" | "none";
  direction?: "row" | "column";
  gap?: number;
}

export interface PenpotShapeUpdate {
  id: string;
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  layout?: string;
  layoutFlexDir?: string;
  layoutGap?: { rowGap?: number; columnGap?: number };
  layoutPadding?: { p1: number; p2: number; p3: number; p4: number };
}

/** Serializable props for form fill + handles (on data-fe-props). */
export interface BoxPropsPayload {
  id: string;
  label: string;
  tag: HtmlTag;
  x: number;
  y: number;
  width: number;
  height: number;
  padT: number;
  padR: number;
  padB: number;
  padL: number;
  marT: number;
  marR: number;
  marB: number;
  marL: number;
  display: "block" | "flex" | "grid" | "none";
  direction: "row" | "column";
  gap: number;
  overflow: string;
  boxSizing: string;
  widthUnit: string;
  heightUnit: string;
  minWidthUnit: string;
  maxWidthUnit: string;
  minHeightUnit: string;
  maxHeightUnit: string;
  gapUnit: string;
  fontSizeUnit: string;
  borderWidthUnit: string;
  borderRadiusUnit: string;
  xUnit: string;
  yUnit: string;
  position: string;
  insetT: string;
  insetR: string;
  insetB: string;
  insetL: string;
  zIndex: number;
  fontSize: number;
  fontWeight: string;
  textAlign: string;
  color: string;
  background: string;
  borderRadius: number;
  borderWidth: number;
  borderColor: string;
  opacity: number;
  visibility: "visible" | "hidden";
  bindingName: string;
  libraryOverride: string;
  sourceFile: string;
  sourceLine: number;
  elementId: string;
  className: string;
  href: string;
  target: string;
  src: string;
  alt: string;
  inputType: string;
  placeholder: string;
  nameAttr: string;
  valueAttr: string;
  textContent: string;
  customAttrs: CustomAttr[];
  events: EventBinding[];
  apiMode: string;
  apiUrl: string;
  apiMethod: string;
  apiMockBody: string;
  keepInHtml: boolean;
  adapterProps: Record<string, string>;
  pageEvents: EventBinding[];
  borderStyle: string;
  lineHeight: string;
  letterSpacing: string;
  textDecoration: string;
  alignItems: string;
  justifyContent: string;
  minWidth: string;
  maxWidth: string;
  minHeight: string;
  maxHeight: string;
}

export function findBox(root: BoxNode, id: string): BoxNode | null {
  if (root.id === id) return root;
  for (const c of root.children ?? []) {
    const hit = findBox(c, id);
    if (hit) return hit;
  }
  return null;
}

export function boxToProps(node: BoxNode): BoxPropsPayload {
  const tag = node.tag ?? defaultTagForLabel(node.label);
  return {
    id: node.id,
    label: node.label || node.id,
    tag,
    x: node.x,
    y: node.y,
    width: node.width,
    height: node.height,
    padT: node.padding?.top ?? 0,
    padR: node.padding?.right ?? 0,
    padB: node.padding?.bottom ?? 0,
    padL: node.padding?.left ?? 0,
    marT: node.margin?.top ?? 0,
    marR: node.margin?.right ?? 0,
    marB: node.margin?.bottom ?? 0,
    marL: node.margin?.left ?? 0,
    display: node.display ?? "flex",
    direction: node.direction ?? "column",
    gap: node.gap ?? 0,
    overflow: node.overflow ?? "visible",
    boxSizing: node.boxSizing ?? "border-box",
    widthUnit: node.units?.width ?? "px",
    heightUnit: node.units?.height ?? "px",
    minWidthUnit: node.units?.minWidth ?? "px",
    maxWidthUnit: node.units?.maxWidth ?? "px",
    minHeightUnit: node.units?.minHeight ?? "px",
    maxHeightUnit: node.units?.maxHeight ?? "px",
    gapUnit: node.units?.gap ?? "px",
    fontSizeUnit: node.units?.fontSize ?? "px",
    borderWidthUnit: node.units?.borderWidth ?? "px",
    borderRadiusUnit: node.units?.borderRadius ?? "px",
    xUnit: node.units?.x ?? "px",
    yUnit: node.units?.y ?? "px",
    position: node.position ?? "relative",
    insetT: node.insetT === "" || node.insetT == null ? "" : String(node.insetT),
    insetR: node.insetR === "" || node.insetR == null ? "" : String(node.insetR),
    insetB: node.insetB === "" || node.insetB == null ? "" : String(node.insetB),
    insetL: node.insetL === "" || node.insetL == null ? "" : String(node.insetL),
    zIndex: node.zIndex ?? 0,
    fontSize: node.fontSize ?? 16,
    fontWeight: node.fontWeight ?? "400",
    textAlign: node.textAlign ?? "left",
    color: node.color ?? "",
    background: node.background ?? "",
    borderRadius: node.borderRadius ?? 0,
    borderWidth: node.borderWidth ?? 0,
    borderColor: node.borderColor ?? "",
    opacity: node.opacity ?? 100,
    visibility: node.visibility ?? "visible",
    bindingName: node.bindingName || "",
    libraryOverride: node.libraryOverride ?? "",
    sourceFile: node.sourceFile || "",
    sourceLine: node.sourceLine ?? 1,
    elementId: node.elementId || "",
    className: node.className || "",
    href: node.href || "",
    target: node.target || "",
    src: node.src || "",
    alt: node.alt || "",
    inputType: node.inputType || "text",
    placeholder: node.placeholder || "",
    nameAttr: node.nameAttr || "",
    valueAttr: node.valueAttr || "",
    textContent: node.textContent || node.label || "",
    customAttrs: node.customAttrs ? node.customAttrs.map((a) => ({ ...a })) : [],
    events: node.events ? node.events.map((e) => ({ ...e })) : [],
    apiMode: node.apiMode || "off",
    apiUrl: node.apiUrl || "",
    apiMethod: node.apiMethod || "GET",
    apiMockBody: node.apiMockBody || "",
    keepInHtml: node.keepInHtml ?? false,
    adapterProps: node.adapterProps ? { ...node.adapterProps } : {},
    pageEvents: node.pageEvents ? node.pageEvents.map((e) => ({ ...e })) : [],
    borderStyle: node.borderStyle || "solid",
    lineHeight: node.lineHeight != null ? String(node.lineHeight) : "",
    letterSpacing: node.letterSpacing != null ? String(node.letterSpacing) : "",
    textDecoration: node.textDecoration || "none",
    alignItems: node.alignItems || "stretch",
    justifyContent: node.justifyContent || "flex-start",
    minWidth: node.minWidth === "" || node.minWidth == null ? "" : String(node.minWidth),
    maxWidth: node.maxWidth === "" || node.maxWidth == null ? "" : String(node.maxWidth),
    minHeight: node.minHeight === "" || node.minHeight == null ? "" : String(node.minHeight),
    maxHeight: node.maxHeight === "" || node.maxHeight == null ? "" : String(node.maxHeight),
  };
}

export function applyBoxPatch(root: BoxNode, patch: BoxPatch): BoxNode {
  if (root.id === patch.nodeId) {
    return {
      ...root,
      x: patch.x ?? root.x,
      y: patch.y ?? root.y,
      width: patch.width ?? root.width,
      height: patch.height ?? root.height,
      padding: patch.padding ?? root.padding,
      display: patch.display ?? root.display,
      direction: patch.direction ?? root.direction,
      gap: patch.gap ?? root.gap,
    };
  }
  return {
    ...root,
    children: (root.children ?? []).map((c) => applyBoxPatch(c, patch)),
  };
}

export function applyLibraryOverride(
  root: BoxNode,
  nodeId: string,
  override: string | null,
): BoxNode {
  if (root.id === nodeId) {
    return { ...root, libraryOverride: override };
  }
  return {
    ...root,
    children: (root.children ?? []).map((c) => applyLibraryOverride(c, nodeId, override)),
  };
}

/** Insert a child under parentId (Webflow Add Elements). */
export function addChildBox(root: BoxNode, parentId: string, child: BoxNode): BoxNode {
  if (root.id === parentId) {
    return { ...root, children: [...(root.children ?? []), child] };
  }
  return {
    ...root,
    children: (root.children ?? []).map((c) => addChildBox(c, parentId, child)),
  };
}

export function createBoxFromAdd(
  id: string,
  opts: {
    tag: HtmlTag;
    label: string;
    width?: number;
    height?: number;
    textContent?: string;
    display?: BoxNode["display"];
    direction?: BoxNode["direction"];
  },
): BoxNode {
  return {
    id,
    label: opts.label,
    tag: opts.tag,
    x: 0,
    y: 0,
    width: opts.width ?? 120,
    height: opts.height ?? 40,
    display: opts.display ?? "flex",
    direction: opts.direction ?? "column",
    textContent: opts.textContent,
    background: opts.tag === "img" || opts.tag === "video" ? "#e2e8f0" : undefined,
  };
}

export function patchToPenpotUpdate(patch: BoxPatch): PenpotShapeUpdate {
  const update: PenpotShapeUpdate = { id: patch.nodeId };
  if (patch.x !== undefined) update.x = patch.x;
  if (patch.y !== undefined) update.y = patch.y;
  if (patch.width !== undefined) update.width = patch.width;
  if (patch.height !== undefined) update.height = patch.height;
  if (patch.display === "flex" || patch.display === "grid") {
    update.layout = patch.display;
  } else if (patch.display === "block") {
    update.layout = undefined;
  }
  if (patch.direction === "row") update.layoutFlexDir = "row";
  if (patch.direction === "column") update.layoutFlexDir = "column";
  if (patch.gap !== undefined) {
    update.layoutGap = { rowGap: patch.gap, columnGap: patch.gap };
  }
  if (patch.padding) {
    update.layoutPadding = {
      p1: patch.padding.top,
      p2: patch.padding.right,
      p3: patch.padding.bottom,
      p4: patch.padding.left,
    };
  }
  return update;
}

export function vscodeFileUrl(file: string, line: number, workspaceRoot?: string): string {
  const abs =
    file.startsWith("/") || /^[A-Za-z]:[\\/]/.test(file)
      ? file.replace(/\\/g, "/")
      : `${(workspaceRoot ?? "").replace(/\/$/, "")}/${file}`.replace(/\\/g, "/");
  const safeLine = Number.isFinite(line) && line > 0 ? Math.floor(line) : 1;
  return `vscode://file${abs.startsWith("/") ? abs : `/${abs}`}:${safeLine}`;
}

export function renderBoxTreeHtml(
  root: BoxNode,
  selectedId: string | null,
  mode: "preview" | "edit" = "preview",
): string {
  return renderNode(root, selectedId, true, mode);
}

function renderNode(
  node: BoxNode,
  selectedId: string | null,
  isRoot: boolean,
  mode: "preview" | "edit",
): string {
  const selected = mode === "edit" && node.id === selectedId ? " is-selected" : "";
  const pad = node.padding;
  const styleParts = [
    `width:${isRoot ? "100%" : `${node.width / 16}rem`}`,
    `min-height:${node.height / 16}rem`,
    node.display ? `display:${node.display}` : "",
    node.direction && node.display === "flex" ? `flex-direction:${node.direction}` : "",
    node.gap !== undefined ? `gap:${node.gap / 16}rem` : "",
    pad
      ? `padding:${pad.top / 16}rem ${pad.right / 16}rem ${pad.bottom / 16}rem ${pad.left / 16}rem`
      : "",
    node.background ? `background:${node.background}` : "",
  ].filter(Boolean);

  const kids = (node.children ?? [])
    .map((c) => renderNode(c, selectedId, false, mode))
    .join("");
  const label = escapeAttr(node.label || node.id);
  const props = escapeAttr(JSON.stringify(boxToProps(node)));
  const source = escapeAttr(buildNodeSource(node, { projectUiLibrary: "radix" }));
  const interactive =
    mode === "edit"
      ? ` role="button" tabindex="0" aria-label="箱 ${label}"`
      : "";
  const srcAttrs =
    node.sourceFile != null
      ? ` data-fe-file="${escapeAttr(node.sourceFile)}" data-fe-line="${node.sourceLine ?? 1}"`
      : "";

  return `<div class="fe-box${selected}" data-node-id="${escapeAttr(node.id)}" data-testid="box-${escapeAttr(node.id)}" data-fe-props="${props}" data-fe-source="${source}" style="${styleParts.join(";")}"${srcAttrs}${interactive}>
  <span class="fe-box-label">${escapeHtml(node.label || node.id)}</span>
  ${kids}
</div>`;
}

export function renderOutlineHtml(root: BoxNode, selectedId: string | null): string {
  return `<div class="fe-outline" data-testid="outline" role="tree">${renderOutlineNode(root, selectedId, true)}</div>`;
}

function renderOutlineNode(node: BoxNode, selectedId: string | null, expanded: boolean): string {
  const kids = node.children ?? [];
  const hasKids = kids.length > 0;
  const sel = node.id === selectedId ? " is-selected" : "";
  const twist = hasKids
    ? `<button type="button" class="fe-outline-twist" data-testid="outline-twist-${escapeAttr(node.id)}" aria-expanded="${expanded ? "true" : "false"}" aria-label="${expanded ? "折叠" : "展开"}">${expanded ? "▾" : "▸"}</button>`
    : `<span class="fe-outline-twist is-leaf" aria-hidden="true"></span>`;
  const childHtml = hasKids
    ? `<ul class="fe-outline-children" ${expanded ? "" : "hidden"}>${kids
        .map((c) => `<li>${renderOutlineNode(c, selectedId, true)}</li>`)
        .join("")}</ul>`
    : "";

  return `<div class="fe-outline-node${sel}" data-node-id="${escapeAttr(node.id)}" data-testid="outline-${escapeAttr(node.id)}">
  <div class="fe-outline-row">
    ${twist}
    <button type="button" class="fe-outline-label" data-node-id="${escapeAttr(node.id)}">${escapeHtml(node.label || node.id)}</button>
  </div>
  ${childHtml}
</div>`;
}

/** Empty / starter page tree for non-home demo pages (visible switch). */
export function demoPageTree(pageId: string, pageName: string): BoxNode {
  const title = pageName || pageId;
  return {
    id: "page",
    label: "页面 Page",
    tag: "section",
    className: "page",
    x: 0,
    y: 0,
    width: 390,
    height: 720,
    display: "flex",
    direction: "column",
    gap: 16,
    padding: { top: 24, right: 16, bottom: 24, left: 16 },
    background: "color-mix(in srgb, CanvasText 4%, Canvas)",
    sourceFile: "packages/plugin/src/ui/boxEdit.ts",
    sourceLine: 509,
    bindingName: "Page",
    children: [
      {
        id: `${pageId}-hero`,
        label: "页头 Hero",
        tag: "header",
        className: "hero",
        x: 16,
        y: 24,
        width: 358,
        height: 120,
        display: "flex",
        direction: "column",
        gap: 8,
        padding: { top: 16, right: 16, bottom: 16, left: 16 },
        background: "color-mix(in srgb, AccentColor 14%, Canvas)",
        sourceFile: "packages/plugin/src/ui/boxEdit.ts",
        sourceLine: 530,
        bindingName: "Hero",
        children: [
          {
            id: `${pageId}-title`,
            label: "标题 Title",
            tag: "h1",
            textContent: title,
            x: 0,
            y: 0,
            width: 326,
            height: 40,
            background: "color-mix(in srgb, CanvasText 12%, Canvas)",
            sourceFile: "packages/plugin/src/ui/boxEdit.ts",
            sourceLine: 548,
            bindingName: "Title",
            display: "block",
            direction: "row",
            gap: 0,
            padding: { top: 0, right: 0, bottom: 0, left: 0 },
          },
        ],
      },
    ],
  };
}

export function demoBoxTree(): BoxNode {
  return {
    id: "page",
    label: "页面 Page",
    tag: "section",
    className: "page",
    x: 0,
    y: 0,
    width: 390,
    height: 720,
    display: "flex",
    direction: "column",
    gap: 16,
    padding: { top: 24, right: 16, bottom: 24, left: 16 },
    background: "color-mix(in srgb, CanvasText 4%, Canvas)",
    sourceFile: "packages/plugin/src/ui/shell.ts",
    sourceLine: 55,
    bindingName: "Page",
    children: [
      {
        id: "hero",
        label: "Hero",
        tag: "header",
        className: "hero",
        x: 16,
        y: 24,
        width: 358,
        height: 160,
        display: "flex",
        direction: "column",
        gap: 8,
        padding: { top: 16, right: 16, bottom: 16, left: 16 },
        background: "color-mix(in srgb, AccentColor 18%, Canvas)",
        sourceFile: "packages/plugin/src/ui/shell.ts",
        sourceLine: 82,
        bindingName: "Hero",
        libraryOverride: null,
        children: [
          {
            id: "title",
            label: "Title",
            tag: "h1",
            textContent: "Welcome",
            x: 0,
            y: 0,
            width: 326,
            height: 40,
            background: "color-mix(in srgb, CanvasText 12%, Canvas)",
            sourceFile: "packages/plugin/src/ui/shell.ts",
            sourceLine: 96,
            bindingName: "Title",
            display: "block",
            direction: "row",
            gap: 0,
            padding: { top: 0, right: 0, bottom: 0, left: 0 },
          },
          {
            id: "cta",
            label: "CTA",
            tag: "button",
            textContent: "Get started",
            inputType: "button",
            x: 0,
            y: 48,
            width: 120,
            height: 36,
            background: "color-mix(in srgb, AccentColor 55%, Canvas)",
            sourceFile: "packages/plugin/src/ui/boxEdit.ts",
            sourceLine: 153,
            bindingName: "Button",
            libraryOverride: "radix",
            display: "flex",
            direction: "row",
            gap: 4,
            padding: { top: 8, right: 12, bottom: 8, left: 12 },
            events: [{ type: "click", action: "navigate:/signup" }],
          },
        ],
      },
      {
        id: "body",
        label: "Body",
        tag: "main",
        x: 16,
        y: 200,
        width: 358,
        height: 240,
        display: "flex",
        direction: "column",
        gap: 12,
        padding: { top: 12, right: 12, bottom: 12, left: 12 },
        background: "color-mix(in srgb, CanvasText 6%, Canvas)",
        sourceFile: "packages/plugin/src/ui/shell.ts",
        sourceLine: 110,
        bindingName: "Body",
        children: [
          {
            id: "hero-img",
            label: "Hero Image",
            tag: "img",
            className: "hero-img",
            src: "https://example.com/hero.jpg",
            alt: "Hero",
            x: 0,
            y: 0,
            width: 334,
            height: 120,
            background: "#e2e8f0",
            sourceFile: "packages/plugin/src/ui/boxEdit.ts",
            sourceLine: 198,
            bindingName: "HeroImage",
            display: "block",
            padding: { top: 0, right: 0, bottom: 0, left: 0 },
            gap: 0,
            direction: "row",
          },
          {
            id: "card-a",
            label: "Card A",
            tag: "article",
            className: "card",
            x: 0,
            y: 0,
            width: 334,
            height: 72,
            background: "color-mix(in srgb, CanvasText 10%, Canvas)",
            sourceFile: "packages/plugin/src/ui/boxEdit.ts",
            sourceLine: 200,
            bindingName: "Card",
            display: "block",
            padding: { top: 8, right: 8, bottom: 8, left: 8 },
            gap: 0,
            direction: "column",
          },
          {
            id: "card-b",
            label: "Card B",
            tag: "article",
            className: "card",
            x: 0,
            y: 84,
            width: 334,
            height: 72,
            background: "color-mix(in srgb, CanvasText 10%, Canvas)",
            sourceFile: "packages/plugin/src/ui/boxEdit.ts",
            sourceLine: 210,
            bindingName: "Card",
            libraryOverride: "none",
            display: "block",
            padding: { top: 8, right: 8, bottom: 8, left: 8 },
            gap: 0,
            direction: "column",
          },
        ],
      },
    ],
  };
}

function escapeHtml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function escapeAttr(s: string): string {
  return escapeHtml(s).replace(/"/g, "&quot;");
}

/** Inline UI script: tabs, hover guides, handles (interact.js), form fill, outline. */
export function boxInteractScript(): string {
  return `(function(){
  var selected=null;
  var hoverId=null;
  var baseline=null;
  var lastSize={w:0,h:0};
  var MIN_PX=16;
  var shell=document.querySelector(".fe-shell");
  var workspaceRoot=shell&&shell.getAttribute("data-workspace-root")||"";
  var device=document.querySelector(".fe-device");
  var canvas=document.querySelector(".fe-canvas");
  var guides=null;
  var interactInst=null;

  function mode(){ return shell&&shell.getAttribute("data-mode")==="edit"?"edit":"preview"; }
  function isPreviewHost(){
    return !!(shell&&shell.getAttribute("data-preview-host"))||!!document.getElementById("__fe_livereload");
  }
  var localHist={undo:[],redo:[]};
  var MAX_LOCAL=20;
  function snapTree(){
    var out={};
    document.querySelectorAll(".fe-box[data-node-id][data-fe-props]").forEach(function(el){
      out[el.getAttribute("data-node-id")]=el.getAttribute("data-fe-props");
    });
    return out;
  }
  function applyPropsStyles(box,props){
    if(!box||!props) return;
    if(props.width!=null) box.style.width=(Math.max(16,Number(props.width))/16)+"rem";
    if(props.height!=null) box.style.minHeight=(Math.max(16,Number(props.height))/16)+"rem";
    if(props.display) box.style.display=props.display==="none"?"none":props.display;
    if(props.direction) box.style.flexDirection=props.direction;
    if(props.gap!=null) box.style.gap=(Number(props.gap)/16)+"rem";
    if(props.padT!=null||props.padR!=null||props.padB!=null||props.padL!=null){
      box.style.padding=((props.padT||0)/16)+"rem "+((props.padR||0)/16)+"rem "+((props.padB||0)/16)+"rem "+((props.padL||0)/16)+"rem";
    }
    if(props.marT!=null||props.marR!=null||props.marB!=null||props.marL!=null){
      box.style.margin=((props.marT||0)/16)+"rem "+((props.marR||0)/16)+"rem "+((props.marB||0)/16)+"rem "+((props.marL||0)/16)+"rem";
    }
    if(props.overflow) box.style.overflow=props.overflow;
    if(props.position) box.style.position=props.position;
    if(props.zIndex!=null) box.style.zIndex=String(props.zIndex);
    if(props.fontSize!=null) box.style.fontSize=(Number(props.fontSize)/16)+"rem";
    if(props.fontWeight) box.style.fontWeight=props.fontWeight;
    if(props.textAlign) box.style.textAlign=props.textAlign;
    box.style.color=props.color||"";
    if(props.background) box.style.background=props.background;
    if(props.borderRadius!=null) box.style.borderRadius=(Number(props.borderRadius)/16)+"rem";
    if(props.borderWidth!=null) box.style.borderWidth=(Number(props.borderWidth)/16)+"rem";
    if(props.borderColor) box.style.borderColor=props.borderColor;
    if(props.opacity!=null) box.style.opacity=String(Number(props.opacity)/100);
    if(props.visibility) box.style.visibility=props.visibility;
    box.setAttribute("data-fe-props",JSON.stringify(props));
  }
  function restoreTree(snap){
    Object.keys(snap||{}).forEach(function(id){
      var el=document.querySelector('.fe-box[data-node-id="'+CSS.escape(id)+'"]');
      if(!el) return;
      try{
        var props=JSON.parse(snap[id]);
        applyPropsStyles(el,props);
      }catch(e){}
    });
    var sel=document.querySelector(".fe-box.is-selected");
    if(sel) fillForm(parseProps(sel),{resetBaseline:true});
  }
  var needsHistPush=true;
  function armHistory(){ needsHistPush=true; }
  function ensureHistPush(){
    if(!isPreviewHost()||!needsHistPush) return;
    localHist.undo.push(snapTree());
    while(localHist.undo.length>MAX_LOCAL) localHist.undo.shift();
    localHist.redo.length=0;
    needsHistPush=false;
  }
  function localUndo(){
    if(!isPreviewHost()||!localHist.undo.length) return false;
    var prev=localHist.undo.pop();
    localHist.redo.push(snapTree());
    restoreTree(prev);
    armHistory();
    return true;
  }
  function localRedo(){
    if(!isPreviewHost()||!localHist.redo.length) return false;
    var next=localHist.redo.pop();
    localHist.undo.push(snapTree());
    restoreTree(next);
    armHistory();
    return true;
  }
  function post(type,payload){
    var msg={source:"frontendengineer",type:type,payload:payload||{}};
    try{ parent.postMessage(msg,"*"); }catch(e){}
    try{ window.postMessage(msg,"*"); }catch(e){}
  }
  function vscodeUrl(file,line){
    if(!file) return "";
    var abs=file;
    var isAbs=file.charAt(0)==="/"||(file.length>1&&file.charAt(1)===":");
    if(!isAbs){
      var root=workspaceRoot||"";
      var last=root.charAt(root.length-1);
      if(last==="/"||last==="\\\\") root=root.slice(0,-1);
      abs=root?root+"/"+file:file;
    }
    abs=String(abs).split("\\\\").join("/");
    if(abs.charAt(0)!=="/") abs="/"+abs;
    return "vscode://file"+abs+":"+(line||1);
  }
  function openSource(el){
    if(!el) return;
    var file=el.getAttribute("data-fe-file");
    var line=Number(el.getAttribute("data-fe-line")||"1");
    var url=vscodeUrl(file,line);
    if(!url) return;
    post("source.open",{file:file,line:line,url:url});
    try{ window.open(url,"_blank"); }catch(e){}
  }
  function parseProps(el){
    if(!el) return null;
    var raw=el.getAttribute("data-fe-props");
    if(!raw) return null;
    try{ return JSON.parse(raw); }catch(e){ return null; }
  }
  function ensureGuides(){
    if(!canvas||guides) return;
    guides=document.createElement("div");
    guides.className="fe-guides";
    guides.innerHTML='<div class="fe-guide fe-guide-v"></div><div class="fe-guide fe-guide-h"></div><div class="fe-guide-label" data-testid="guide-label"></div>';
    canvas.appendChild(guides);
  }
  function clearHover(){
    document.querySelectorAll(".fe-box.is-hover").forEach(function(el){el.classList.remove("is-hover");});
    hoverId=null;
    if(guides) guides.classList.remove("is-on");
  }
  function showHover(box){
    if(mode()!=="edit"||!box) return;
    var id=box.getAttribute("data-node-id");
    if(id===selected) { clearHover(); return; }
    clearHover();
    hoverId=id;
    box.classList.add("is-hover");
    ensureGuides();
    if(!guides||!device||!canvas) return;
    var br=box.getBoundingClientRect();
    var cr=canvas.getBoundingClientRect();
    var gv=guides.querySelector(".fe-guide-v");
    var gh=guides.querySelector(".fe-guide-h");
    var gl=guides.querySelector(".fe-guide-label");
    var left=br.left-cr.left;
    var top=br.top-cr.top;
    gv.style.transform="translateX("+left+"px)";
    gv.style.height=canvas.clientHeight+"px";
    gh.style.transform="translateY("+top+"px)";
    gh.style.width=canvas.clientWidth+"px";
    var props=parseProps(box);
    gl.textContent=(props&&props.label?props.label:id)+"  "+Math.round(br.width)+"×"+Math.round(br.height);
    gl.style.transform="translate("+left+"px,"+Math.max(0,top-22)+"px)";
    guides.classList.add("is-on");
  }
  function setSeg(name,value){
    var el=document.querySelector('[data-testid=seg-'+name+']')||document.querySelector('[data-radix-toggle="'+name+'"]');
    if(el){
      el.setAttribute("data-value",value);
      if("value" in el) el.value=value;
    }
    var hidden=document.querySelector('[data-testid=box-form] [name="'+name+'"]');
    if(hidden) hidden.value=value;
  }
  var STYLE_KEYS=["x","y","width","height","gap","padT","padR","padB","padL","marT","marR","marB","marL","display","direction","overflow","boxSizing","position","insetT","insetR","insetB","insetL","zIndex","fontSize","fontWeight","textAlign","color","background","borderRadius","borderWidth","borderColor","opacity","visibility"];
  var ATTR_KEYS=["tag","elementId","className","href","target","src","alt","inputType","placeholder","nameAttr","valueAttr","textContent","apiMode","apiUrl","apiMethod","apiMockBody"];
  function markDirty(){
    var form=document.querySelector("[data-testid=box-form]");
    if(!form||!baseline) return;
    STYLE_KEYS.concat(ATTR_KEYS).forEach(function(k){
      var input=form.querySelector('[name="'+k+'"]');
      var cur=input?String(input.value):"";
      var base=baseline[k]==null?"":String(baseline[k]);
      var dirty=cur!==base;
      var wrap=input&&(input.closest(".fe-row")||input.closest("label")||input.closest(".fe-field"));
      if(wrap) wrap.classList.toggle("is-dirty",dirty);
      if(input) input.classList.toggle("is-dirty",dirty);
    });
    ["display","direction","visibility"].forEach(function(k){
      var seg=document.querySelector("[data-testid=seg-"+k+"]")||document.querySelector('[data-radix-toggle="'+k+'"]');
      if(!seg) return;
      var cur=String(seg.getAttribute("data-value")||seg.value||"");
      var base=baseline[k]==null?"":String(baseline[k]);
      var dirty=cur!==base;
      seg.classList.toggle("is-dirty",dirty);
      var row=seg.closest(".fe-row")||seg.closest(".fe-field");
      if(row) row.classList.toggle("is-dirty",dirty);
    });
    var lib=document.querySelector("[data-testid=library-override]");
    if(lib){
      var v=lib.value==="inherit"?"":String(lib.value||"");
      var b=baseline.libraryOverride==null||baseline.libraryOverride===""?"":String(baseline.libraryOverride);
      var dirty=v!==b;
      var picker=lib.closest(".fe-lib-picker");
      if(picker) picker.classList.toggle("is-dirty",dirty);
      lib.classList.toggle("is-dirty",dirty);
    }
  }
  function syncColorUi(name,css){
    var root=document.querySelector('[data-color-field="'+name+'"]');
    if(!root) return;
    var hexInput=root.querySelector('[data-color-hex="'+name+'"]');
    var picker=root.querySelector('[data-color-picker="'+name+'"]');
    var val=css==null||css===""?"transparent":String(css);
    var transparent=val==="transparent"||val==="rgba(0,0,0,0)";
    if(hexInput) hexInput.value=val;
    var hex="#000000";
    if(/^#[0-9a-fA-F]{6}$/.test(val)) hex=val.toLowerCase();
    else if(/^#[0-9a-fA-F]{3}$/.test(val)){
      hex="#"+val[1]+val[1]+val[2]+val[2]+val[3]+val[3];
    } else if(/^rgba?\\(/i.test(val)){
      var m=val.match(/(\\d+)\\s*,\\s*(\\d+)\\s*,\\s*(\\d+)/);
      if(m){
        var h=function(n){return ("0"+Number(n).toString(16)).slice(-2);};
        hex="#"+h(m[1])+h(m[2])+h(m[3]);
      }
    }
    if(picker){ picker.value=hex; picker.disabled=transparent; }
  }
  function setColorValue(name,css,opts){
    var form=document.querySelector("[data-testid=box-form]");
    var input=form&&form.querySelector('[name="'+name+'"]');
    if(input) input.value=css;
    syncColorUi(name,css);
    if(!opts||opts.silent!==true){
      markDirty();
      applyLiveToCanvas();
      commitPatch();
    }
  }
  function syncPositionBoard(pos){
    var board=document.querySelector("[data-testid=position-board]");
    if(board) board.hidden=pos==="static";
    ["insetT","insetR","insetB","insetL","zIndex"].forEach(function(n){
      var el=document.querySelector('[data-testid=box-form] [name="'+n+'"]');
      if(el) el.disabled=pos==="static";
    });
  }
  function syncApiFields(mode){
    var wrap=document.querySelector("[data-api-fields]");
    if(wrap) wrap.hidden=mode==="off";
  }
  function applyPosPreset(kind){
    var map={
      tl:{insetT:0,insetR:"",insetB:"",insetL:0},
      tc:{insetT:0,insetR:"",insetB:"",insetL:""},
      tr:{insetT:0,insetR:0,insetB:"",insetL:""},
      ml:{insetT:"",insetR:"",insetB:"",insetL:0},
      mr:{insetT:"",insetR:0,insetB:"",insetL:""},
      bl:{insetT:"",insetR:"",insetB:0,insetL:0},
      bc:{insetT:"",insetR:"",insetB:0,insetL:""},
      br:{insetT:"",insetR:0,insetB:0,insetL:""},
      full:{insetT:0,insetR:0,insetB:0,insetL:0}
    };
    var vals=map[kind];
    if(!vals) return;
    var form=document.querySelector("[data-testid=box-form]");
    if(!form) return;
    Object.keys(vals).forEach(function(k){
      var el=form.querySelector('[name="'+k+'"]');
      if(el) el.value=vals[k]===""?"":String(vals[k]);
    });
    markDirty();
    applyLiveToCanvas();
    commitPatch();
  }
  function fillForm(props,opts){
    var form=document.querySelector("[data-testid=box-form]");
    if(!form||!props) return;
    var resetBaseline=!opts||opts.resetBaseline!==false;
    var map={
      nodeId:props.id,x:props.x,y:props.y,width:props.width,height:props.height,gap:props.gap,
      padT:props.padT,padR:props.padR,padB:props.padB,padL:props.padL,
      marT:props.marT,marR:props.marR,marB:props.marB,marL:props.marL,
      display:props.display,direction:props.direction,overflow:props.overflow,position:props.position,zIndex:props.zIndex,
      insetT:props.insetT,insetR:props.insetR,insetB:props.insetB,insetL:props.insetL,
      fontSize:props.fontSize,fontWeight:props.fontWeight,textAlign:props.textAlign,color:props.color,
      background:props.background,borderRadius:props.borderRadius,borderWidth:props.borderWidth,borderColor:props.borderColor,
      opacity:props.opacity,visibility:props.visibility,
      tag:props.tag,elementId:props.elementId,className:props.className,href:props.href,target:props.target,
      src:props.src,alt:props.alt,inputType:props.inputType,placeholder:props.placeholder,
      nameAttr:props.nameAttr,valueAttr:props.valueAttr,textContent:props.textContent,
      apiMode:props.apiMode,apiUrl:props.apiUrl,apiMethod:props.apiMethod,apiMockBody:props.apiMockBody
    };
    Object.keys(map).forEach(function(k){
      var input=form.querySelector('[name="'+k+'"]');
      if(input) input.value=map[k]==null?"":map[k];
    });
    setSeg("display",props.display||"flex");
    setSeg("direction",props.direction||"column");
    setSeg("visibility",props.visibility||"visible");
    syncPositionBoard(props.position||"relative");
    syncApiFields(props.apiMode||"off");
    var title=document.querySelector("[data-testid=component-title]");
    if(title) title.textContent=props.label||props.id;
    var tagBadge=document.querySelector("[data-testid=tag-badge]");
    if(tagBadge) tagBadge.textContent=props.tag||"div";
    var bn=document.querySelector("[data-testid=binding-name]");
    if(bn) bn.textContent=props.bindingName||props.label||"未绑定";
    var lib=document.querySelector("[data-testid=library-override]");
    if(lib){
      var v=props.libraryOverride||"";
      lib.value=v;
      setLibraryUi(v||"inherit");
    }
    var openBtn=document.querySelector("[data-testid=open-source]");
    if(openBtn){
      openBtn.disabled=!props.sourceFile;
      openBtn.setAttribute("data-fe-file",props.sourceFile||"");
      openBtn.setAttribute("data-fe-line",String(props.sourceLine||1));
    }
    var eff=document.querySelector("[data-testid=effective-library]");
    if(eff){
      var project=document.querySelector("[data-testid=project-library]");
      var pLib=project?project.textContent:"radix";
      eff.textContent=props.libraryOverride?props.libraryOverride:pLib;
    }
    syncColorUi("color",props.color||"");
    syncColorUi("background",props.background||"transparent");
    syncColorUi("borderColor",props.borderColor||"");
    updateTypePanels(props.tag||"div");
    renderEvents(props.events||[]);
    renderPageEvents(props.pageEvents||[]);
    renderCustomAttrs(props.customAttrs||[]);
    syncNodeSource(props.id);
    if(resetBaseline){
      armHistory();
      baseline=JSON.parse(JSON.stringify(props));
      lastSize={w:Number(props.width)||0,h:Number(props.height)||0};
    }
    markDirty();
  }
  function setLibraryUi(id){
    var libId=id||"inherit";
    var hidden=document.querySelector("[data-testid=library-override]");
    if(hidden) hidden.value=libId==="inherit"?"":libId;
    var nameEl=document.querySelector("[data-testid=lib-current-name]");
    document.querySelectorAll("[data-lib-id]").forEach(function(btn){
      var on=btn.getAttribute("data-lib-id")===libId;
      btn.classList.toggle("is-active",on);
      if(on&&nameEl){
        var strong=btn.querySelector("strong");
        nameEl.textContent=strong?strong.textContent:libId;
      }
    });
  }
  function updateTypePanels(tag){
    document.querySelectorAll("[data-show-for]").forEach(function(el){
      var list=(el.getAttribute("data-show-for")||"").split(",");
      el.hidden=list.indexOf(tag)<0 && list.indexOf("*")<0;
    });
    document.querySelectorAll("[data-hide-for]").forEach(function(el){
      var list=(el.getAttribute("data-hide-for")||"").split(",");
      if(list.indexOf(tag)>=0) el.hidden=true;
    });
  }
  function renderEvents(events){
    var list=document.querySelector("[data-testid=events-list]");
    if(!list) return;
    list.innerHTML="";
    if(!events||!events.length){
      list.innerHTML='<div class="fe-ix-empty" data-testid="events-empty">选中元素后点击 +，在用户交互时触发动作。</div>';
      return;
    }
    events.forEach(function(ev,i){
      var row=document.createElement("div");
      row.className="fe-ix-card fe-event-row";
      row.setAttribute("data-testid","ix-card-"+i);
      row.innerHTML='<div class="fe-ix-card-body"><strong>'+String(ev.type)+'</strong><span>→ '+String(ev.action||"")+'</span></div><button type="button" data-event-remove="'+i+'" aria-label="删除">×</button>';
      list.appendChild(row);
    });
  }
  function renderPageEvents(events){
    var list=document.querySelector("[data-testid=page-events-list]");
    if(!list) return;
    list.innerHTML="";
    if(!events||!events.length){
      list.innerHTML='<div class="fe-ix-empty" data-testid="page-events-empty">页面加载时可触发动作。</div>';
      return;
    }
    events.forEach(function(ev,i){
      var row=document.createElement("div");
      row.className="fe-ix-card fe-event-row";
      row.setAttribute("data-testid","ix-page-card-"+i);
      row.innerHTML='<div class="fe-ix-card-body"><strong>'+String(ev.type)+'</strong><span>→ '+String(ev.action||"")+'</span></div><button type="button" data-page-event-remove="'+i+'" aria-label="删除">×</button>';
      list.appendChild(row);
    });
  }
  function applyIxAction(action, box){
    if(!box||!action) return;
    if(action==="show"){ box.style.display=""; box.style.visibility="visible"; box.style.opacity="1"; }
    else if(action==="hide"){ box.style.visibility="hidden"; }
    else if(action==="opacity"){ box.style.opacity="0.4"; }
    else if(action.indexOf("navigate")==0){
      var path=action.replace(/^navigate:?\\s*/,"")||"/";
      post("ix.navigate",{path:path});
    }
  }
  function syncNodeSource(nodeId){
    var box=document.querySelector('.fe-box[data-node-id="'+CSS.escape(nodeId||"")+'"]');
    var raw=box?box.getAttribute("data-fe-source")||"":"";
    var text=raw.replace(/&quot;/g,'"').replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/&amp;/g,"&");
    var host=document.querySelector("[data-testid=node-source]");
    var side=document.querySelector("[data-testid=panel-component]");
    if(!host&&side){
      host=document.createElement("div");
      host.className="fe-node-source";
      host.setAttribute("data-testid","node-source");
      host.innerHTML='<div class="fe-node-source-bar"><button type="button" class="fe-node-source-toggle" data-testid="node-source-toggle" aria-expanded="true">源码</button></div><div class="fe-node-source-body"><button type="button" class="fe-monaco-copy" data-testid="node-source-copy" title="复制到剪贴板" aria-label="复制到剪贴板"><span data-lucide="Copy" aria-hidden="true"></span></button><div class="fe-radix-host fe-monaco-host" data-radix-monaco data-testid="node-source-editor" data-readonly="true"></div><pre class="fe-node-source-fallback fe-monaco-fallback" data-testid="node-source-text"></pre></div>';
      var tabs=side.querySelector("[data-radix-prop-tabs],.fe-prop-tabs-host,.fe-prop-tabs");
      if(tabs) side.insertBefore(host,tabs);
      else side.insertBefore(host,side.firstChild);
    }
    if(!host) return;
    var monaco=host.querySelector("[data-radix-monaco]");
    var pre=host.querySelector("[data-testid=node-source-text]");
    if(monaco){
      monaco.setAttribute("data-value",raw);
      monaco.setAttribute("data-readonly","true");
      if(window.__feSetMonacoValue&&monaco.dataset.radixMounted){
        window.__feSetMonacoValue(monaco,text);
      } else if(window.__feMountMonaco) {
        if(monaco.dataset.radixMounted){
          monaco.dataset.radixMounted="";
          monaco.innerHTML="";
        }
        window.__feMountMonaco(monaco);
      } else {
        monaco.textContent=text;
        monaco.classList.add("fe-monaco-fallback");
      }
    }
    if(pre){ pre.textContent=text; pre.hidden=true; }
  }
  function renderCustomAttrs(attrs){
    var list=document.querySelector("[data-testid=custom-attrs-list]");
    if(!list) return;
    list.innerHTML="";
    (attrs||[]).forEach(function(a,i){
      var row=document.createElement("div");
      row.className="fe-custom-attr-row";
      row.innerHTML='<code>'+String(a.name)+'</code><span>'+String(a.value||"")+'</span><button type="button" data-attr-remove="'+i+'" aria-label="删除">×</button>';
      list.appendChild(row);
    });
    if(!attrs||!attrs.length){
      list.innerHTML='<p class="fe-hint">无自定义属性</p>';
    }
  }
  function applyLiveToCanvas(){
    var form=document.querySelector("[data-testid=box-form]");
    var box=document.querySelector(".fe-box.is-selected");
    if(!form||!box) return;
    ensureHistPush();
    var fd=new FormData(form);
    var num=function(k){ var v=fd.get(k); return v===""||v==null?undefined:Number(v); };
    var display=String(fd.get("display")||"");
    if(display) box.style.display=display==="none"?"none":display;
    var direction=String(fd.get("direction")||"");
    if(direction) box.style.flexDirection=direction;
    var pt=num("padT"),pr=num("padR"),pb=num("padB"),pl=num("padL");
    if(pt!==undefined||pr!==undefined||pb!==undefined||pl!==undefined){
      box.style.padding=((pt||0)/16)+"rem "+((pr||0)/16)+"rem "+((pb||0)/16)+"rem "+((pl||0)/16)+"rem";
    }
    var mt=num("marT"),mr=num("marR"),mb=num("marB"),ml=num("marL");
    if(mt!==undefined||mr!==undefined||mb!==undefined||ml!==undefined){
      box.style.margin=((mt||0)/16)+"rem "+((mr||0)/16)+"rem "+((mb||0)/16)+"rem "+((ml||0)/16)+"rem";
    }
    var ov=String(fd.get("overflow")||"");
    if(ov) box.style.overflow=ov;
    var boxSizing=String(fd.get("boxSizing")||"");
    if(boxSizing) box.style.boxSizing=boxSizing;
    var applyLen=function(cssProp,name){
      var unit=String(fd.get(name+"Unit")||"px");
      var raw=fd.get(name);
      if(unit==="auto"){ box.style[cssProp]="auto"; return; }
      if(raw===""||raw==null) return;
      var n=Number(raw);
      if(isNaN(n)) return;
      if(unit==="px") box.style[cssProp]=(n/16)+"rem";
      else box.style[cssProp]=n+unit;
    };
    applyLen("width","width");
    applyLen("height","height");
    applyLen("minWidth","minWidth");
    applyLen("maxWidth","maxWidth");
    applyLen("minHeight","minHeight");
    applyLen("maxHeight","maxHeight");
    applyLen("fontSize","fontSize");
    applyLen("gap","gap");
    var pos=String(fd.get("position")||"");
    if(pos) box.style.position=pos;
    var insetVal=function(k){
      var v=fd.get(k);
      if(v===""||v==null) return "auto";
      return (Number(v)/16)+"rem";
    };
    if(pos && pos!=="static"){
      box.style.top=insetVal("insetT");
      box.style.right=insetVal("insetR");
      box.style.bottom=insetVal("insetB");
      box.style.left=insetVal("insetL");
    } else {
      box.style.top=""; box.style.right=""; box.style.bottom=""; box.style.left="";
    }
    var zi=num("zIndex");
    if(zi!==undefined) box.style.zIndex=String(zi);
    var fs=num("fontSize");
    if(fs!==undefined) box.style.fontSize=(fs/16)+"rem";
    var fw=String(fd.get("fontWeight")||"");
    if(fw) box.style.fontWeight=fw;
    var ta=String(fd.get("textAlign")||"");
    if(ta) box.style.textAlign=ta;
    var color=String(fd.get("color")||"");
    box.style.color=color||"";
    var bg=String(fd.get("background")||"");
    if(bg) box.style.background=bg;
    var br=num("borderRadius");
    if(br!==undefined) box.style.borderRadius=(br/16)+"rem";
    var bw=num("borderWidth");
    var bc=String(fd.get("borderColor")||"");
    if(bw!==undefined) box.style.borderWidth=(bw/16)+"rem";
    if(bc) box.style.borderColor=bc;
    if(bw||bc) box.style.borderStyle=bw?"solid":"";
    var op=num("opacity");
    if(op!==undefined) box.style.opacity=String(op/100);
    var vis=String(fd.get("visibility")||"");
    if(vis) box.style.visibility=vis;
    var props=parseProps(box)||{};
    STYLE_KEYS.concat(ATTR_KEYS).forEach(function(k){
      var v=fd.get(k);
      if(v!=null) props[k]=isNaN(Number(v))||String(v).trim()===""||["tag","elementId","className","href","target","src","alt","inputType","placeholder","nameAttr","valueAttr","textContent","display","direction","overflow","position","fontWeight","textAlign","color","background","borderColor","visibility"].indexOf(k)>=0?String(v):Number(v);
    });
    box.setAttribute("data-fe-props",JSON.stringify(props));
  }
  function unmountHandles(){
    document.querySelectorAll(".fe-handles").forEach(function(el){el.remove();});
    if(interactInst&&window.interact){
      try{ window.interact(".fe-box.is-selected").unset(); }catch(e){}
      interactInst=null;
    }
  }
  function mountHandles(box){
    unmountHandles();
    if(!box||mode()!=="edit") return;
    var overlay=document.createElement("div");
    overlay.className="fe-handles";
    overlay.setAttribute("data-testid","resize-handles");
    ["nw","n","ne","e","se","s","sw","w"].forEach(function(dir){
      var h=document.createElement("span");
      h.className="fe-handle fe-handle-"+dir;
      h.dataset.dir=dir;
      overlay.appendChild(h);
    });
    box.appendChild(overlay);
    if(!window.interact) return;
    var props0=parseProps(box)||{};
    lastSize={w:Number(props0.width)||0,h:Number(props0.height)||0};
    interactInst=window.interact(box).resizable({
      edges:{
        left:".fe-handle-w, .fe-handle-nw, .fe-handle-sw",
        right:".fe-handle-e, .fe-handle-ne, .fe-handle-se",
        top:".fe-handle-n, .fe-handle-nw, .fe-handle-ne",
        bottom:".fe-handle-s, .fe-handle-sw, .fe-handle-se"
      },
      listeners:{
        move:function(event){
          var t=event.target;
          t.style.transform="";
          ensureHistPush();
          var rawW=Math.round(event.rect.width);
          var rawH=Math.round(event.rect.height);
          var w=Math.max(MIN_PX, rawW);
          var h=Math.max(MIN_PX, rawH);
          // Past min: keep last committed size so panel stops updating while box is visually stuck.
          if(rawW<MIN_PX) w=lastSize.w>0?Math.max(MIN_PX,lastSize.w):MIN_PX;
          if(rawH<MIN_PX) h=lastSize.h>0?Math.max(MIN_PX,lastSize.h):MIN_PX;
          t.style.width=(w/16)+"rem";
          t.style.minHeight=(h/16)+"rem";
          if(w===lastSize.w && h===lastSize.h) return;
          lastSize={w:w,h:h};
          var props=parseProps(t)||{};
          props.width=w;
          props.height=h;
          t.setAttribute("data-fe-props",JSON.stringify(props));
          fillForm(props,{resetBaseline:false});
        },
        end:function(event){
          var t=event.target;
          t.style.transform="";
          var props=parseProps(t);
          if(!props) return;
          props.width=lastSize.w;
          props.height=lastSize.h;
          t.style.width=(lastSize.w/16)+"rem";
          t.style.minHeight=(lastSize.h/16)+"rem";
          t.setAttribute("data-fe-props",JSON.stringify(props));
          fillForm(props,{resetBaseline:false});
          post("box.patch",{nodeId:props.id,width:props.width,height:props.height});
          armHistory();
        }
      },
      modifiers:[
        window.interact.modifiers.restrictSize({min:{width:MIN_PX,height:MIN_PX}})
      ],
      inertia:false
    });
  }
  function setMode(next){
    if(!shell) return;
    shell.setAttribute("data-mode",next);
    document.querySelectorAll("[data-testid=tab-preview],[data-testid=tab-edit]").forEach(function(btn){
      var on=btn.getAttribute("data-mode-target")===next;
      btn.setAttribute("aria-selected",on?"true":"false");
      btn.classList.toggle("is-active",on);
    });
    var side=document.querySelector("[data-testid=edit-side]");
    if(side) side.hidden=next!=="edit";
    var left=document.querySelector("[data-testid=left-chrome]");
    if(left) left.hidden=next!=="edit";
    clearHover();
    if(next==="preview"){
      selected=null;
      unmountHandles();
      document.querySelectorAll(".fe-box.is-selected,.fe-outline-node.is-selected").forEach(function(el){el.classList.remove("is-selected");});
    } else if(selected){
      var el=document.querySelector('.fe-box[data-node-id="'+CSS.escape(selected)+'"]');
      if(el){ el.classList.add("is-selected"); mountHandles(el); fillForm(parseProps(el)); }
    }
    post("view.mode",{mode:next});
  }
  function currentLeftPanel(){
    var active=document.querySelector(".fe-rail-btn.is-active,[data-testid=rail-radix] button[aria-pressed=true]");
    if(active&&active.getAttribute("data-left-panel")) return active.getAttribute("data-left-panel");
    var open=document.querySelector("[data-left-panel-body]:not([hidden])");
    return open?open.getAttribute("data-left-panel-body"):"none";
  }
  function setLeftPanel(panel){
    var next=panel||"none";
    document.querySelectorAll("[data-left-panel]").forEach(function(btn){
      var on=btn.getAttribute("data-left-panel")===next;
      btn.classList.toggle("is-active",on);
      btn.setAttribute("aria-pressed",on?"true":"false");
    });
    var wrap=document.querySelector("[data-testid=left-panel]");
    if(wrap) wrap.hidden=next==="none";
    document.querySelectorAll("[data-left-panel-body]").forEach(function(sec){
      sec.hidden=sec.getAttribute("data-left-panel-body")!==next;
    });
    var railHost=document.querySelector("[data-radix-rail]");
    if(railHost) railHost.setAttribute("data-value",next);
    post("left.panel",{panel:next});
  }
  function toggleLeftPanel(name){
    var cur=currentLeftPanel();
    setLeftPanel(cur===name?"none":name);
  }
  function setPropPane(tab){
    document.querySelectorAll("[data-prop-pane]").forEach(function(btn){
      var on=btn.getAttribute("data-prop-pane")===tab;
      btn.classList.toggle("is-active",on);
      btn.setAttribute("aria-selected",on?"true":"false");
    });
    document.querySelectorAll("[data-prop-panel]").forEach(function(panel){
      panel.hidden=panel.getAttribute("data-prop-panel")!==tab;
    });
  }
  function select(id){
    if(mode()!=="edit") return;
    selected=id;
    clearHover();
    document.querySelectorAll(".fe-box.is-selected").forEach(function(el){el.classList.remove("is-selected");});
    document.querySelectorAll(".fe-outline-node.is-selected").forEach(function(el){el.classList.remove("is-selected");});
    var box=document.querySelector('.fe-box[data-node-id="'+CSS.escape(id)+'"]');
    if(box) box.classList.add("is-selected");
    var item=document.querySelector('.fe-outline-node[data-node-id="'+CSS.escape(id)+'"]');
    if(item) item.classList.add("is-selected");
    fillForm(parseProps(box),{resetBaseline:true});
    mountHandles(box);
    post("box.select",{nodeId:id});
  }
  function isTypingTarget(el){
    if(!el||!(el instanceof Element)) return false;
    var tag=(el.tagName||"").toLowerCase();
    if(tag==="input"||tag==="textarea"||tag==="select") return true;
    if(el.isContentEditable) return true;
    return !!el.closest("input,textarea,select,[contentEditable]");
  }
  document.addEventListener("keydown",function(ev){
    var key=String(ev.key||"").toLowerCase();
    var mod=ev.ctrlKey||ev.metaKey;
    if(mod){
      if(key==="enter"){
        ev.preventDefault();
        var exp=document.querySelector("[data-testid=export]");
        if(exp) exp.click();
        return;
      }
      if(key==="z"){
        if(isTypingTarget(ev.target)) return;
        ev.preventDefault();
        if(ev.shiftKey) post("history.redo",{});
        else post("history.undo",{});
        return;
      }
      if(key==="y"){
        if(isTypingTarget(ev.target)) return;
        ev.preventDefault();
        post("history.redo",{});
      }
      return;
    }
    if(isTypingTarget(ev.target)) return;
    if(mode()!=="edit") return;
    if(key==="a"){ ev.preventDefault(); toggleLeftPanel("add"); }
    else if(key==="p"){ ev.preventDefault(); toggleLeftPanel("pages"); }
    else if(key==="z"){ ev.preventDefault(); toggleLeftPanel("navigator"); }
  });
  // Preview host: apply undo/redo + page switch locally (Penpot host re-renders the shell instead)
  window.addEventListener("message",function(ev){
    var d=ev.data;
    if(!d||d.source!=="frontendengineer") return;
    if(d.type==="history.undo") localUndo();
    if(d.type==="history.redo") localRedo();
    if(d.type==="page.select"&&d.payload&&d.payload.pageId) selectPageLocal(d.payload.pageId);
    if(d.type==="page.add") addPageLocal();
  });
  document.querySelectorAll("[data-mode-target]").forEach(function(btn){
    btn.addEventListener("click",function(){ setMode(btn.getAttribute("data-mode-target")||"preview"); });
  });
  document.querySelectorAll("[data-left-panel]").forEach(function(btn){
    btn.addEventListener("click",function(){
      var force=btn.getAttribute("data-force-panel");
      if(force){
        btn.removeAttribute("data-force-panel");
        setLeftPanel(force);
        return;
      }
      toggleLeftPanel(btn.getAttribute("data-left-panel")||"navigator");
    });
  });
  document.addEventListener("fe-left-panel",function(ev){
    var d=ev.detail||{};
    setLeftPanel(d.panel||"none");
  });
  document.querySelectorAll("[data-prop-pane]").forEach(function(btn){
    btn.addEventListener("click",function(){ setPropPane(btn.getAttribute("data-prop-pane")||"style"); });
  });
  document.querySelectorAll("[data-add-element]").forEach(function(btn){
    btn.addEventListener("click",function(){
      var elId=btn.getAttribute("data-add-element");
      if(!elId) return;
      var rootBox=document.querySelector(".fe-box[data-node-id]");
      var parentId=selected||(rootBox&&rootBox.getAttribute("data-node-id"))||"page";
      post("box.add",{elementId:elId,parentId:parentId});
    });
  });
  var addSearch=document.querySelector("[data-testid=add-search]");
  if(addSearch){
    addSearch.addEventListener("input",function(){
      var q=String(addSearch.value||"").trim().toLowerCase();
      document.querySelectorAll(".fe-add-item").forEach(function(item){
        var label=(item.querySelector(".fe-add-label")&&item.querySelector(".fe-add-label").textContent)||"";
        var tag=(item.querySelector(".fe-add-tag")&&item.querySelector(".fe-add-tag").textContent)||"";
        var id=item.getAttribute("data-add-element")||"";
        var hit=!q||label.toLowerCase().indexOf(q)>=0||tag.toLowerCase().indexOf(q)>=0||id.indexOf(q)>=0;
        item.hidden=!hit;
      });
      document.querySelectorAll(".fe-add-group").forEach(function(g){
        var any=false;
        g.querySelectorAll(".fe-add-item").forEach(function(i){ if(!i.hidden) any=true; });
        g.hidden=!any;
      });
    });
  }
  var pagePackMem={};
  function seedPagePacks(){
    document.querySelectorAll("template[data-page-pack]").forEach(function(tpl){
      var id=tpl.getAttribute("data-page-pack");
      if(!id||pagePackMem[id]) return;
      var stageEl=tpl.content.querySelector("[data-pack-stage]");
      var outlineEl=tpl.content.querySelector("[data-pack-outline]");
      pagePackMem[id]={
        stage:stageEl?stageEl.innerHTML:"",
        outline:outlineEl?outlineEl.innerHTML:""
      };
    });
    var cur=shell&&shell.getAttribute("data-page-id")||"home";
    var deviceEl=document.querySelector(".fe-device");
    var navEl=document.querySelector("[data-testid=navigator-scroll]");
    if(deviceEl&&!pagePackMem[cur]){
      pagePackMem[cur]={stage:deviceEl.innerHTML,outline:navEl?navEl.innerHTML:""};
    }
  }
  function markPageActive(pageId){
    if(shell) shell.setAttribute("data-page-id",pageId);
    document.querySelectorAll("[data-page-id]").forEach(function(btn){
      var id=btn.getAttribute("data-page-id");
      btn.classList.toggle("is-active",id===pageId);
    });
    var hint=document.querySelector("[data-testid=sync-hint]");
    if(hint){
      var nameBtn=document.querySelector('[data-page-id="'+CSS.escape(pageId)+'"] .fe-page-name');
      hint.textContent="页面 Page → "+(nameBtn?nameBtn.textContent:pageId);
    }
  }
  function selectPageLocal(pageId){
    if(!pageId||!isPreviewHost()) return false;
    seedPagePacks();
    var cur=shell&&shell.getAttribute("data-page-id")||"home";
    if(cur===pageId){ markPageActive(pageId); return true; }
    var deviceEl=document.querySelector(".fe-device");
    var navEl=document.querySelector("[data-testid=navigator-scroll]");
    if(!deviceEl) return false;
    unmountHandles();
    selected=null;
    pagePackMem[cur]={stage:deviceEl.innerHTML,outline:navEl?navEl.innerHTML:""};
    var pack=pagePackMem[pageId];
    if(!pack){
      pack={stage:'<div class="fe-box" data-node-id="page" data-testid="box-page"><p class="empty">空页面 Empty page</p></div>',outline:'<p class="empty">无大纲 No outline</p>'};
      pagePackMem[pageId]=pack;
    }
    deviceEl.innerHTML=pack.stage;
    if(navEl) navEl.innerHTML=pack.outline;
    markPageActive(pageId);
    setLeftPanel("pages");
    return true;
  }
  function addPageLocal(){
    if(!isPreviewHost()) return false;
    seedPagePacks();
    var list=document.querySelector(".fe-pages-list");
    if(!list) return false;
    var n=list.querySelectorAll("[data-page-id]").length+1;
    var id="page-"+n;
    var name="页面 "+n+" Page "+n;
    var path="/page-"+n;
    var btn=document.createElement("button");
    btn.type="button";
    btn.className="fe-page-row";
    btn.setAttribute("data-page-id",id);
    btn.setAttribute("data-testid","page-"+id);
    btn.innerHTML='<span class="fe-page-name">'+name+'</span><code class="fe-page-path">'+path+"</code>";
    btn.addEventListener("click",function(){
      if(!selectPageLocal(id)) post("page.select",{pageId:id});
    });
    list.appendChild(btn);
    pagePackMem[id]={
      stage:'<div class="fe-box" data-node-id="page" data-fe-props="{}" data-testid="box-page" style="display:flex;flex-direction:column;gap:1rem;padding:1.5rem 1rem;min-height:20rem"><header class="fe-box" data-node-id="'+id+'-hero" data-fe-props="{}" style="padding:1rem;background:color-mix(in srgb, AccentColor 14%, Canvas)"><h1 style="margin:0;font-size:1.25rem">'+name+"</h1></header></div>",
      outline:'<div class="fe-outline" data-testid="outline" role="tree"><div class="fe-outline-node" data-node-id="page"><div class="fe-outline-row"><button type="button" class="fe-outline-label" data-node-id="page">页面 Page</button></div></div></div>'
    };
    selectPageLocal(id);
    return true;
  }
  function applyLocale(next){
    if(next!=="zh"&&next!=="en") return;
    try{ localStorage.setItem("fe-locale",next); }catch(e){}
    if(shell) shell.setAttribute("data-locale",next);
    var dictEl=document.getElementById("fe-i18n");
    var dict=null;
    try{ dict=dictEl?JSON.parse(dictEl.textContent||"{}"):null; }catch(e){ dict=null; }
    var pack=dict&&dict[next]?dict[next]:null;
    if(pack){
      document.querySelectorAll("[data-i18n]").forEach(function(el){
        var k=el.getAttribute("data-i18n");
        if(k&&pack[k]!=null) el.textContent=pack[k];
      });
      document.querySelectorAll("[data-i18n-placeholder]").forEach(function(el){
        var k=el.getAttribute("data-i18n-placeholder");
        if(k&&pack[k]!=null) el.setAttribute("placeholder",pack[k]);
      });
    }
    document.querySelectorAll(".fe-lang-opt").forEach(function(el){
      var isZh=el.textContent.trim()==="中";
      el.classList.toggle("is-active", next==="zh"?isZh:!isZh);
    });
    post("locale.set",{locale:next});
  }
  try{
    var savedLoc=localStorage.getItem("fe-locale");
    if(savedLoc&&shell&&shell.getAttribute("data-locale")!==savedLoc) applyLocale(savedLoc);
  }catch(e){}
  var langBtn=document.querySelector("[data-locale-toggle]");
  if(langBtn){
    langBtn.addEventListener("click",function(){
      var cur=(shell&&shell.getAttribute("data-locale"))||"zh";
      applyLocale(cur==="zh"?"en":"zh");
    });
  }
  function readFilesAsAssets(fileList,done){
    var files=[].slice.call(fileList||[]);
    if(!files.length){ done([]); return; }
    var out=[];
    var left=files.length;
    files.forEach(function(file){
      var reader=new FileReader();
      reader.onload=function(){
        out.push({
          id:"up-"+Date.now().toString(36)+"-"+Math.random().toString(36).slice(2,6),
          label:file.name||"asset",
          src:String(reader.result||""),
          kind:file.type&&file.type.indexOf("video")===0?"video":"image",
          bytes:file.size||0,
          mime:file.type||""
        });
        left-=1;
        if(left<=0) done(out);
      };
      reader.onerror=function(){ left-=1; if(left<=0) done(out); };
      reader.readAsDataURL(file);
    });
  }
  function appendAssetCards(items){
    var grid=document.querySelector("[data-testid=asset-grid]");
    if(!grid||!items||!items.length) return;
    var empty=grid.querySelector(".empty");
    if(empty) empty.remove();
    items.forEach(function(it){
      var card=document.createElement("div");
      card.className="fe-asset-card";
      card.setAttribute("data-asset-id",it.id);
      card.setAttribute("data-asset-src",it.src);
      card.setAttribute("data-testid","asset-"+it.id);
      var thumb=it.kind==="video"
        ?'<span class="fe-asset-thumb fe-asset-thumb--file" aria-hidden="true">▶</span>'
        :'<img class="fe-asset-thumb" src="'+it.src+'" alt="" />';
      card.innerHTML='<button type="button" class="fe-asset-preview" data-asset-apply="'+it.src+'">'+thumb+'</button><div class="fe-asset-info"><span class="fe-asset-label">'+String(it.label||"").replace(/</g,"&lt;")+'</span></div><button type="button" class="fe-asset-del" data-asset-delete="'+it.id+'" aria-label="delete">×</button>';
      grid.prepend(card);
      var del=card.querySelector("[data-asset-delete]");
      if(del) del.addEventListener("click",function(ev){
        ev.preventDefault();
        ev.stopPropagation();
        card.remove();
        post("asset.delete",{id:it.id});
      });
      var apply=card.querySelector("[data-asset-apply]");
      if(apply) apply.addEventListener("click",function(){
        post("asset.apply",{src:it.src,nodeId:selected});
      });
    });
  }
  function ingestAssets(fileList){
    readFilesAsAssets(fileList,function(items){
      if(!items.length) return;
      appendAssetCards(items);
      post("asset.upload",{items:items});
    });
  }
  function wireAssetPanel(){
    var fileInput=document.querySelector("[data-asset-file]");
    if(fileInput){
      fileInput.addEventListener("change",function(){
        ingestAssets(fileInput.files);
        fileInput.value="";
      });
    }
    var drop=document.querySelector("[data-asset-drop]");
    if(drop){
      ["dragenter","dragover"].forEach(function(evName){
        drop.addEventListener(evName,function(ev){ ev.preventDefault(); drop.classList.add("is-dragover"); });
      });
      ["dragleave","drop"].forEach(function(evName){
        drop.addEventListener(evName,function(ev){
          ev.preventDefault();
          drop.classList.remove("is-dragover");
          if(evName==="drop"&&ev.dataTransfer&&ev.dataTransfer.files){
            ingestAssets(ev.dataTransfer.files);
          }
        });
      });
    }
    document.querySelectorAll("[data-asset-view]").forEach(function(btn){
      btn.addEventListener("click",function(){
        var view=btn.getAttribute("data-asset-view")||"grid";
        var panel=document.querySelector("[data-testid=panel-assets]");
        if(panel) panel.setAttribute("data-asset-view",view);
        document.querySelectorAll("[data-asset-view]").forEach(function(b){
          b.classList.toggle("is-active",b.getAttribute("data-asset-view")===view);
        });
        post("asset.view",{view:view});
      });
    });
    document.querySelectorAll("[data-asset-delete]").forEach(function(btn){
      btn.addEventListener("click",function(ev){
        ev.preventDefault();
        ev.stopPropagation();
        post("asset.delete",{id:btn.getAttribute("data-asset-delete")});
      });
    });
    var search=document.querySelector("[data-testid=asset-search]");
    if(search){
      search.addEventListener("input",function(){
        var q=String(search.value||"").trim().toLowerCase();
        document.querySelectorAll(".fe-asset-card").forEach(function(card){
          var label=(card.querySelector(".fe-asset-label")&&card.querySelector(".fe-asset-label").textContent)||"";
          card.hidden=!!q&&label.toLowerCase().indexOf(q)<0;
        });
      });
    }
    var selSearch=document.querySelector("[data-testid=sel-search]");
    if(selSearch){
      selSearch.addEventListener("input",function(){
        var q=String(selSearch.value||"").trim().toLowerCase();
        document.querySelectorAll(".fe-sel-row").forEach(function(row){
          var name=(row.querySelector(".fe-sel-name")&&row.querySelector(".fe-sel-name").textContent)||"";
          row.hidden=!!q&&name.toLowerCase().indexOf(q)<0;
        });
      });
    }
  }
  wireAssetPanel();
  seedPagePacks();
  document.querySelectorAll("[data-page-id]").forEach(function(btn){
    btn.addEventListener("click",function(){
      var pageId=btn.getAttribute("data-page-id");
      if(selectPageLocal(pageId)) return;
      post("page.select",{pageId:pageId});
    });
  });
  var pageAdd=document.querySelector("[data-testid=page-add]");
  if(pageAdd){
    pageAdd.addEventListener("click",function(){
      if(addPageLocal()) return;
      post("page.add",{});
    });
  }
  document.addEventListener("mouseover",function(ev){
    if(mode()!=="edit") return;
    var t=ev.target;
    if(!(t instanceof Element)) return;
    var box=t.closest(".fe-box");
    if(box&&box.getAttribute("data-node-id")) showHover(box);
  });
  document.addEventListener("mouseout",function(ev){
    var t=ev.target;
    if(!(t instanceof Element)) return;
    if(t.closest(".fe-device")&&(!ev.relatedTarget||!(ev.relatedTarget instanceof Element)||!ev.relatedTarget.closest(".fe-device"))){
      clearHover();
    }
  });
  document.addEventListener("click",function(ev){
    var t=ev.target;
    if(!(t instanceof Element)) return;
    if(mode()!=="edit") return;
    var twist=t.closest(".fe-outline-twist");
    if(twist&&!twist.classList.contains("is-leaf")){
      ev.preventDefault();
      ev.stopPropagation();
      var node=twist.closest(".fe-outline-node");
      var kids=node&&node.querySelector(":scope > .fe-outline-children");
      if(!kids) return;
      var open=kids.hasAttribute("hidden");
      if(open){ kids.removeAttribute("hidden"); twist.setAttribute("aria-expanded","true"); twist.textContent="▾"; }
      else { kids.setAttribute("hidden",""); twist.setAttribute("aria-expanded","false"); twist.textContent="▸"; }
      return;
    }
    var olabel=t.closest(".fe-outline-label");
    if(olabel&&olabel.getAttribute("data-node-id")){
      ev.preventDefault();
      select(olabel.getAttribute("data-node-id"));
      setSideTab("component");
      return;
    }
    if(t.closest(".fe-handle")||t.closest(".fe-handles")) return;
    var box=t.closest(".fe-box");
    if(box&&box.getAttribute("data-node-id")){
      ev.preventDefault();
      if(ev.altKey) openSource(box);
      select(box.getAttribute("data-node-id"));
      setSideTab("component");
    }
  });
  var openBtn=document.querySelector("[data-testid=open-source]");
  if(openBtn) openBtn.addEventListener("click",function(){ openSource(openBtn); });
  function selectedProps(){
    var box=document.querySelector('.fe-box.is-selected');
    return box?{box:box,props:parseProps(box)||{events:[],customAttrs:[]}}:null;
  }
  function commitPatch(){
    if(mode()!=="edit") return;
    var form=document.querySelector("[data-testid=box-form]");
    if(!form) return;
    var fd=new FormData(form);
    var nodeId=String(fd.get("nodeId")||"");
    if(!nodeId) return;
    var num=function(k){ var v=fd.get(k); return v===""||v==null?undefined:Number(v); };
    var patch={nodeId:nodeId};
    var w=num("width"),h=num("height"),x=num("x"),y=num("y"),gap=num("gap");
    if(w!==undefined) patch.width=Math.max(16,w);
    if(h!==undefined) patch.height=Math.max(16,h);
    if(x!==undefined) patch.x=x;
    if(y!==undefined) patch.y=y;
    if(gap!==undefined) patch.gap=gap;
    var display=String(fd.get("display")||"");
    if(display) patch.display=display;
    var direction=String(fd.get("direction")||"");
    if(direction) patch.direction=direction;
    var pt=num("padT"),pr=num("padR"),pb=num("padB"),pl=num("padL");
    if(pt!==undefined||pr!==undefined||pb!==undefined||pl!==undefined){
      patch.padding={top:pt||0,right:pr||0,bottom:pb||0,left:pl||0};
    }
    post("box.patch",patch);
    applyLiveToCanvas();
    var target=document.querySelector('.fe-box[data-node-id="'+CSS.escape(nodeId)+'"]');
    if(target){
      var props=parseProps(target)||{id:nodeId};
      Object.assign(props,patch);
      if(patch.padding){ props.padT=patch.padding.top; props.padR=patch.padding.right; props.padB=patch.padding.bottom; props.padL=patch.padding.left; }
      STYLE_KEYS.concat(ATTR_KEYS).forEach(function(k){
        var v=fd.get(k);
        if(v!=null) props[k]=String(v);
      });
      var prev=parseProps(target)||{};
      props.events=prev.events||[];
      props.customAttrs=prev.customAttrs||[];
      props.libraryOverride=String(fd.get("libraryOverride")||"");
      target.setAttribute("data-fe-props",JSON.stringify(props));
      // Instant apply: adopt current values as baseline (no confirm step).
      baseline=JSON.parse(JSON.stringify(props));
      lastSize={w:Number(props.width)||0,h:Number(props.height)||0};
      markDirty();
    }
  }
  function onSegChange(name,val){
    var hidden=document.querySelector('[data-testid=box-form] [name="'+name+'"]');
    if(hidden) hidden.value=val;
    markDirty();
    applyLiveToCanvas();
    commitPatch();
    armHistory();
  }
  document.querySelectorAll("[data-testid=seg-display],[data-testid=seg-direction],[data-testid=seg-visibility],[data-radix-toggle]").forEach(function(seg){
    seg.addEventListener("sl-change",function(){
      var sync=seg.getAttribute("data-sync")||seg.getAttribute("data-radix-toggle");
      onSegChange(sync,seg.value||seg.getAttribute("data-value")||"");
    });
    seg.addEventListener("fe-seg-change",function(ev){
      var d=ev.detail||{};
      onSegChange(d.name||seg.getAttribute("data-radix-toggle"),d.value||"");
    });
  });
  var form=document.querySelector("[data-testid=box-form]");
  if(form){
    form.addEventListener("submit",function(ev){ ev.preventDefault(); commitPatch(); });
    form.addEventListener("input",function(ev){
      var t=ev.target;
      if(t&&t.getAttribute&&t.getAttribute("data-color-picker")) return;
      markDirty();
      applyLiveToCanvas();
    });
    form.addEventListener("change",function(ev){
      markDirty();
      applyLiveToCanvas();
      var t=ev.target;
      if(t&&t.getAttribute){
        var nm=t.getAttribute("name");
        if(nm==="tag"){
          updateTypePanels(t.value||"div");
          var box=document.querySelector('.fe-box.is-selected');
          if(box){
            var props=parseProps(box)||{};
            props.tag=t.value;
            box.setAttribute("data-fe-props",JSON.stringify(props));
            var badge=document.querySelector("[data-testid=tag-badge]");
            if(badge) badge.textContent=t.value;
          }
        }
        if(nm==="position") syncPositionBoard(t.value||"static");
        if(nm==="apiMode") syncApiFields(t.value||"off");
      }
      commitPatch();
      armHistory();
    });
    document.addEventListener("input",function(ev){
      var t=ev.target;
      if(!(t instanceof Element)) return;
      var picker=t.getAttribute("data-color-picker");
      if(picker){
        setColorValue(picker,t.value);
        return;
      }
      var hexName=t.getAttribute("data-color-hex");
      if(hexName){
        var v=String(t.value||"").trim();
        if(/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(v)||/^rgba?\\(/i.test(v)||v==="transparent"){
          setColorValue(hexName,v);
        }
        return;
      }
      var rgbFor=t.getAttribute("data-color-rgb-for");
      if(rgbFor){
        var root=document.querySelector('[data-color-field="'+rgbFor+'"]');
        if(!root) return;
        var r=root.querySelector('[data-rgb=r]');
        var g=root.querySelector('[data-rgb=g]');
        var b=root.querySelector('[data-rgb=b]');
        if(!r||!g||!b) return;
        setColorValue(rgbFor,"rgb("+Number(r.value||0)+", "+Number(g.value||0)+", "+Number(b.value||0)+")");
      }
    });
    document.addEventListener("click",function(ev){
      var t=ev.target;
      if(!(t instanceof Element)) return;
      var preset=t.closest("[data-pos-preset]");
      if(preset){
        applyPosPreset(preset.getAttribute("data-pos-preset")||"");
        return;
      }
      if(t.closest("[data-testid=api-test]")){
        var formApi=document.querySelector("[data-testid=box-form]");
        var mode=formApi&&formApi.querySelector('[name="apiMode"]');
        var url=formApi&&formApi.querySelector('[name="apiUrl"]');
        var method=formApi&&formApi.querySelector('[name="apiMethod"]');
        var status=document.querySelector("[data-testid=api-status]");
        var m=mode&&mode.value||"off";
        if(m==="off"){ if(status) status.textContent="已关闭 · 无请求"; return; }
        if(m==="mock"){
          if(status) status.textContent="模拟模式 · 未发网络请求";
          post("api.test",{mode:"mock",url:(url&&url.value)||"",method:(method&&method.value)||"GET"});
          return;
        }
        if(status) status.textContent="连接后端 · 已发出测试（预留）";
        post("api.test",{mode:"live",url:(url&&url.value)||"",method:(method&&method.value)||"GET"});
        return;
      }
      if(t.closest("[data-testid=api-accept-mock]")){
        var mockEl=document.querySelector('[name="apiMockBody"]');
        var st=document.querySelector("[data-testid=api-status]");
        var body=mockEl&&mockEl.value||"";
        post("api.acceptMock",{body:body});
        if(st) st.textContent="已接受模拟数据 · "+(body?body.slice(0,40):"（空）");
        return;
      }
      var setBtn=t.closest("[data-color-set]");
      if(setBtn){
        setColorValue(setBtn.getAttribute("data-color-set"),setBtn.getAttribute("data-color-value")||"transparent");
        return;
      }
      var libBtn=t.closest("[data-lib-id]");
      if(libBtn){
        var libId=libBtn.getAttribute("data-lib-id")||"inherit";
        setLibraryUi(libId);
        var nodeId=document.querySelector("[data-testid=box-form] [name=nodeId]");
        var id=nodeId&&nodeId.value;
        if(id) post("library.override",{nodeId:id,override:libId==="inherit"?null:libId});
        markDirty();
        commitPatch();
        return;
      }
      var rm=t.getAttribute("data-event-remove");
      if(rm!=null){
        var sel=selectedProps();
        if(!sel) return;
        sel.props.events=(sel.props.events||[]).filter(function(_e,i){return String(i)!==rm;});
        sel.box.setAttribute("data-fe-props",JSON.stringify(sel.props));
        renderEvents(sel.props.events);
        markDirty();
        return;
      }
      var arm=t.getAttribute("data-attr-remove");
      if(arm!=null){
        var sel2=selectedProps();
        if(!sel2) return;
        sel2.props.customAttrs=(sel2.props.customAttrs||[]).filter(function(_a,i){return String(i)!==arm;});
        sel2.box.setAttribute("data-fe-props",JSON.stringify(sel2.props));
        renderCustomAttrs(sel2.props.customAttrs);
        markDirty();
      }
    });
    var libSearch=document.querySelector("[data-testid=lib-search]");
    if(libSearch){
      libSearch.addEventListener("input",function(){
        var q=String(libSearch.value||"").toLowerCase().trim();
        document.querySelectorAll("[data-lib-id]").forEach(function(btn){
          var text=(btn.textContent||"").toLowerCase()+" "+(btn.getAttribute("data-lib-id")||"");
          btn.hidden=!!q&&text.indexOf(q)<0;
        });
      });
    }
    var addEv=document.querySelector("[data-testid=event-add]");
    if(addEv){
      addEv.addEventListener("click",function(){
        var typeEl=document.querySelector("[data-testid=event-type]");
        var actEl=document.querySelector("[data-testid=event-action]");
        var sel=selectedProps();
        if(!sel||!typeEl) return;
        var action=(actEl&&actEl.value)||"show";
        sel.props.events=sel.props.events||[];
        sel.props.events.push({type:typeEl.value||"click",action:action});
        sel.box.setAttribute("data-fe-props",JSON.stringify(sel.props));
        renderEvents(sel.props.events);
        applyIxAction(action, sel.box);
        markDirty();
      });
    }
    var addPageEv=document.querySelector("[data-testid=page-event-add]");
    if(addPageEv){
      addPageEv.addEventListener("click",function(){
        var typeEl=document.querySelector("[data-testid=page-event-type]");
        var actEl=document.querySelector("[data-testid=page-event-action]");
        var sel=selectedProps();
        if(!sel||!typeEl) return;
        var action=(actEl&&actEl.value)||"show";
        sel.props.pageEvents=sel.props.pageEvents||[];
        sel.props.pageEvents.push({type:typeEl.value||"pageload",action:action});
        sel.box.setAttribute("data-fe-props",JSON.stringify(sel.props));
        renderPageEvents(sel.props.pageEvents);
        applyIxAction(action, sel.box);
        markDirty();
      });
    }
    var addAttr=document.querySelector("[data-testid=custom-attr-add]");
    if(addAttr){
      addAttr.addEventListener("click",function(){
        var n=document.querySelector("[data-testid=custom-attr-name]");
        var v=document.querySelector("[data-testid=custom-attr-value]");
        var sel=selectedProps();
        if(!sel||!n||!String(n.value||"").trim()) return;
        sel.props.customAttrs=sel.props.customAttrs||[];
        sel.props.customAttrs.push({name:String(n.value).trim(),value:v?String(v.value||""):""});
        sel.box.setAttribute("data-fe-props",JSON.stringify(sel.props));
        renderCustomAttrs(sel.props.customAttrs);
        n.value="";
        if(v) v.value="";
        markDirty();
      });
    }
    document.addEventListener("click",function(ev){
      var t=ev.target;
      if(!(t instanceof Element)) return;
      var rm=t.getAttribute("data-page-event-remove");
      if(rm!=null){
        var sel=selectedProps();
        if(!sel) return;
        sel.props.pageEvents=(sel.props.pageEvents||[]).filter(function(_e,i){return String(i)!==rm;});
        sel.box.setAttribute("data-fe-props",JSON.stringify(sel.props));
        renderPageEvents(sel.props.pageEvents);
        markDirty();
        return;
      }
      var asset=t.closest("[data-asset-src]");
      if(asset){
        var src=asset.getAttribute("data-asset-src")||"";
        var selA=selectedProps();
        post("asset.apply",{src:src,nodeId:selA?selA.props.id:null});
        return;
      }
      var reg=t.closest("[data-testid=adapter-register]");
      if(reg){
        var ta=document.querySelector("[data-testid=adapter-json]");
        post("adapter.register",{json:ta?String(ta.value||""):""});
        return;
      }
      var copyBtn=t.closest("[data-testid=node-source-copy]");
      if(copyBtn){
        var mh=document.querySelector("[data-radix-monaco]");
        var text="";
        if(window.__feGetMonacoValue&&mh) text=window.__feGetMonacoValue(mh)||"";
        if(!text&&mh) text=(mh.getAttribute("data-value")||"").replace(/&quot;/g,'"').replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/&amp;/g,"&");
        var fb=document.querySelector("[data-testid=node-source-text]");
        if(!text&&fb) text=fb.textContent||"";
        try{ if(navigator.clipboard&&navigator.clipboard.writeText) navigator.clipboard.writeText(text); }catch(e){}
        return;
      }
      var toggleSrc=t.closest("[data-testid=node-source-toggle]");
      if(toggleSrc){
        var wrap=document.querySelector("[data-testid=node-source]");
        var body=wrap&&wrap.querySelector(".fe-node-source-body");
        if(body){
          var open=body.hasAttribute("hidden");
          body.hidden=!open;
          toggleSrc.setAttribute("aria-expanded",open?"true":"false");
          post("node-source.toggle",{open:open});
        }
      }
    });
    document.querySelectorAll("[data-comp-rename]").forEach(function(inp){
      inp.addEventListener("change",function(){
        post("component.rename",{nodeId:inp.getAttribute("data-comp-rename"),name:String(inp.value||"")});
      });
    });
    document.querySelectorAll("[data-comp-node] .fe-comp-select").forEach(function(btn){
      btn.addEventListener("click",function(){
        var id=btn.getAttribute("data-node-id");
        if(id) select(id);
      });
    });
    var varAdd=document.querySelector("[data-testid=var-add]");
    if(varAdd) varAdd.addEventListener("click",function(){ post("variable.upsert",{add:true}); });
    document.querySelectorAll("[data-var-id]").forEach(function(row){
      var id=row.getAttribute("data-var-id");
      row.querySelectorAll("input,select").forEach(function(el){
        el.addEventListener("change",function(){
          var nameEl=row.querySelector("[data-var-name]");
          var kindEl=row.querySelector("[data-var-kind]");
          var valEl=row.querySelector("[data-var-value]");
          post("variable.upsert",{
            id:id,
            name:nameEl?nameEl.value:"",
            kind:kindEl?kindEl.value:"color",
            value:valEl?valEl.value:""
          });
        });
      });
    });
    document.querySelectorAll("[data-sel-toggle]").forEach(function(cb){
      cb.addEventListener("change",function(){
        var sel=selectedProps();
        if(!sel) return;
        var name=cb.getAttribute("data-sel-toggle")||"";
        var classes=(sel.props.className||"").split(/\\s+/).filter(Boolean);
        var on=cb.checked;
        if(on&&classes.indexOf(name)<0) classes.push(name);
        if(!on) classes=classes.filter(function(c){return c!==name;});
        sel.props.className=classes.join(" ");
        var form=document.querySelector("[data-testid=box-form]");
        var field=form&&form.querySelector('[name="className"]');
        if(field){ field.value=sel.props.className; }
        sel.box.setAttribute("data-fe-props",JSON.stringify(sel.props));
        markDirty();
      });
    });
    document.querySelectorAll("[data-sel-color],[data-sel-size]").forEach(function(el){
      el.addEventListener("change",function(){
        var row=el.closest("[data-sel-id]");
        if(!row) return;
        var nameEl=row.querySelector("[data-sel-toggle]");
        var name=nameEl?nameEl.getAttribute("data-sel-toggle"):"";
        var colorEl=row.querySelector("[data-sel-color]");
        var sizeEl=row.querySelector("[data-sel-size]");
        post("selector.apply",{
          name:name,
          color:colorEl?colorEl.value:undefined,
          fontSize:sizeEl&&sizeEl.value!==""?Number(sizeEl.value):undefined
        });
      });
    });
    var npmSearch=document.querySelector("[data-testid=adapter-npm-search]");
    if(npmSearch){
      npmSearch.addEventListener("input",function(){
        var hint=document.querySelector("[data-testid=adapter-npm-hint]");
        var q=String(npmSearch.value||"").trim();
        if(hint) hint.hidden=!q;
      });
    }
    /* Panel resize — Webflow-like drag grips */
    (function setupResize(){
      var root=document.documentElement;
      var shellEl=document.querySelector(".fe-shell");
      function rem(){ return parseFloat(getComputedStyle(root).fontSize)||16; }
      function loadW(key, fallback){
        try{
          var v=localStorage.getItem(key);
          if(v!=null&&!isNaN(Number(v))) return Number(v);
        }catch(e){}
        return fallback;
      }
      function applyLeft(wRem){
        var panel=document.querySelector("[data-testid=left-panel]");
        if(!panel) return;
        panel.style.setProperty("--fe-left-panel-w", wRem+"rem");
      }
      function applyRight(wRem){
        var side=document.querySelector("[data-testid=edit-side]");
        if(!side) return;
        side.style.setProperty("--fe-side-w", wRem+"rem");
      }
      applyLeft(loadW("fe-left-panel-w", 15));
      applyRight(loadW("fe-side-w", 18.75));
      var drag=null;
      document.querySelectorAll("[data-resize]").forEach(function(edge){
        edge.addEventListener("pointerdown",function(ev){
          if(ev.button!=null&&ev.button!==0) return;
          ev.preventDefault();
          var kind=edge.getAttribute("data-resize");
          var startX=ev.clientX;
          var startW=kind==="left"
            ? (document.querySelector("[data-testid=left-panel]")||{}).getBoundingClientRect().width
            : (document.querySelector("[data-testid=edit-side]")||{}).getBoundingClientRect().width;
          drag={kind:kind,startX:startX,startW:startW||240,edge:edge};
          edge.classList.add("is-dragging");
          if(shellEl) shellEl.classList.add("is-resizing");
          try{ edge.setPointerCapture(ev.pointerId); }catch(e){}
        });
      });
      window.addEventListener("pointermove",function(ev){
        if(!drag) return;
        var dx=ev.clientX-drag.startX;
        var r=rem();
        if(drag.kind==="left"){
          var w=Math.min(28, Math.max(12, (drag.startW+dx)/r));
          applyLeft(w);
          drag.cur=w;
        } else {
          var w2=Math.min(32, Math.max(15, (drag.startW-dx)/r));
          applyRight(w2);
          drag.cur=w2;
        }
      });
      function endDrag(ev){
        if(!drag) return;
        try{ if(ev&&drag.edge) drag.edge.releasePointerCapture(ev.pointerId); }catch(e){}
        drag.edge&&drag.edge.classList.remove("is-dragging");
        if(shellEl) shellEl.classList.remove("is-resizing");
        try{
          if(drag.kind==="left"&&drag.cur!=null) localStorage.setItem("fe-left-panel-w", String(drag.cur));
          if(drag.kind==="right"&&drag.cur!=null) localStorage.setItem("fe-side-w", String(drag.cur));
        }catch(e){}
        drag=null;
      }
      window.addEventListener("pointerup",endDrag);
      window.addEventListener("pointercancel",endDrag);
    })();
  }
})();`;
}
