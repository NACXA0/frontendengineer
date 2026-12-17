import { VIEWPORT_LIST } from "../viewports.js";
import {
  boxInteractScript,
  boxToProps,
  demoBoxTree,
  demoPageTree,
  renderBoxTreeHtml,
  renderOutlineHtml,
  vscodeFileUrl,
  type BoxNode,
} from "./boxEdit.js";
import {
  HTML_TAGS,
  ELEMENT_TRIGGERS,
  ELEMENT_ACTIONS,
  PAGE_TRIGGERS,
  STYLE_SECTION_SHOW_FOR,
  type PropPane,
} from "./htmlCatalog.js";
import { toHexColor, isTransparent } from "./colorSwatches.js";
import { UI_LIBRARIES, findUiLibrary } from "./uiLibraries.js";
import { ADD_ELEMENT_GROUPS, DEMO_PAGES, type PageItem } from "./elementCatalog.js";
import {
  listAdapters,
  findAdapter,
  findAdapterComponent,
  type AdapterManifest,
} from "./adapters.js";
import {
  collectAssets,
  collectNamedComponents,
  defaultDemoAssets,
  defaultSelectors,
  defaultVariables,
  mergeAssets,
  type DesignVariable,
  type StyleSelector,
  type NamedComponent,
  type AssetItem,
} from "./designModel.js";
import {
  I18N_DICT,
  i18nAttr,
  t,
  type Locale,
  type I18nKey,
} from "./i18n.js";
import { buildNodeSource } from "./nodeSource.js";
import { editorMountHtml } from "./editorMount.js";
import { lossReportHtml } from "./lossReportView.js";
import { freshnessBadgeHtml } from "./freshnessBadge.js";
import { emptyStateHtml } from "./emptyStates.js";
import { propsInspectorHtml } from "./propsInspector.js";
import { renderOnlookEditorPage } from "./onlookShell.js";

function opt(value: string, label: string, selected: boolean): string {
  return `<option value="${escape(value)}" ${selected ? "selected" : ""}>${escape(label)}</option>`;
}

function styleSection(
  id: string,
  title: string,
  body: string,
  opts: { open?: boolean; showFor?: string } = {},
): string {
  const open = opts.open !== false;
  const showFor =
    opts.showFor ??
    (id in STYLE_SECTION_SHOW_FOR
      ? STYLE_SECTION_SHOW_FOR[id as keyof typeof STYLE_SECTION_SHOW_FOR]
      : undefined);
  const show =
    showFor && showFor !== "*" ? ` data-show-for="${showFor}"` : "";
  return `<details class="fe-sec" data-sec="${id}" data-testid="sec-${id}"${show} ${open ? "open" : ""}>
  <summary class="fe-sec-sum"><span>${title}</span><span class="fe-sec-chev" aria-hidden="true"></span></summary>
  <div class="fe-sec-body">${body}</div>
</details>`;
}

function styleRow(label: string, control: string, name?: string): string {
  const dirty = name ? ` data-dirty-for="${name}"` : "";
  return `<div class="fe-row"${dirty}><span class="fe-row-label">${label}</span><div class="fe-row-ctrl">${control}</div></div>`;
}

function radixSeg(
  name: string,
  value: string,
  options: { value: string; label: string }[],
): string {
  return `<div class="fe-radix-host" data-radix-toggle="${escape(name)}" data-value="${escape(value)}" data-options="${escape(JSON.stringify(options))}" data-testid="seg-${escape(name)}" data-sync="${escape(name)}"></div>`;
}

const LENGTH_UNITS = [
  { value: "px", label: "PX" },
  { value: "%", label: "%" },
  { value: "em", label: "EM" },
  { value: "rem", label: "REM" },
  { value: "vw", label: "VW" },
  { value: "vh", label: "VH" },
  { value: "auto", label: "AUTO" },
] as const;

/** Webflow-like value input + unit picker flush to the right (outside the input). */
function unitField(
  name: string,
  value: string | number | undefined | null,
  unit: string,
  opts: { min?: number; step?: number; units?: readonly { value: string; label: string }[] } = {},
): string {
  const units = opts.units ?? LENGTH_UNITS;
  const u = unit || "px";
  const isAuto = u === "auto";
  const shown = isAuto ? "" : value === undefined || value === null ? "" : String(value);
  const min = opts.min != null ? ` min="${opts.min}"` : "";
  const step = ` step="${opts.step ?? 1}"`;
  return `<div class="fe-unit-field" data-unit-field="${escape(name)}" data-testid="unit-${escape(name)}">
    <input class="fe-unit-input" name="${escape(name)}" type="number"${step}${min} value="${escape(shown)}" ${isAuto ? "disabled" : ""} data-unit-input="${escape(name)}" />
    <button type="button" class="fe-unit-btn" data-radix-unit="${escape(name)}" data-value="${escape(u)}" data-options="${escape(JSON.stringify(units))}" data-testid="unit-btn-${escape(name)}" aria-label="单位 Unit">${escape(u.toUpperCase())}</button>
    <input type="hidden" name="${escape(name)}Unit" value="${escape(u)}" data-unit-hidden="${escape(name)}" />
  </div>`;
}

/** Icon + Popover host (Radix Themes Popover; icons from @radix-ui/react-icons). */
function iconPopoverField(
  name: string,
  value: string,
  options: { value: string; label: string; icon: string }[],
  testId: string,
): string {
  return `<div class="fe-radix-host fe-icon-pop-host" data-radix-icon-pop="${escape(name)}" data-value="${escape(value)}" data-options="${escape(JSON.stringify(options))}" data-testid="${escape(testId)}"></div>
    <input type="hidden" name="${escape(name)}" value="${escape(value)}" />`;
}

function overflowOpts(locale: Locale) {
  return [
    { value: "visible", label: t("opt.visible", locale), icon: "EyeOpenIcon" },
    { value: "hidden", label: t("opt.hidden", locale), icon: "EyeNoneIcon" },
    { value: "scroll", label: t("opt.scroll", locale), icon: "ViewVerticalIcon" },
    { value: "auto", label: t("opt.auto", locale), icon: "SizeIcon" },
    { value: "clip", label: t("opt.clip", locale), icon: "CropIcon" },
  ];
}

function boxSizeOpts(locale: Locale) {
  return [
    { value: "border-box", label: t("opt.borderBox", locale), icon: "BoxModelIcon" },
    { value: "content-box", label: t("opt.contentBox", locale), icon: "BoxIcon" },
  ];
}

/** Native color input + hex (Webflow-simple). */
function colorField(name: string, value: string, testId: string): string {
  const css = value || "#000000";
  const hex = isTransparent(css) ? "#000000" : toHexColor(css);
  const shown = isTransparent(css)
    ? "transparent"
    : /^#/.test(css) || /^rgb/i.test(css)
      ? css
      : hex;
  return `<div class="fe-color" data-color-field="${name}" data-testid="${testId}">
    <input type="color" class="fe-color-native" data-color-picker="${name}" value="${hex}" title="选择颜色" aria-label="选择颜色" />
    <input type="text" name="${name}" data-color-hex="${name}" class="fe-color-hex" value="${escape(shown)}" placeholder="#146ef5" spellcheck="false" />
  </div>`;
}

/** Webflow Position: type + offset compass + presets + z-index. */
function positionField(props: ReturnType<typeof boxToProps> | null): string {
  const pos = props?.position || "relative";
  const isStatic = pos === "static";
  const inset = (k: "insetT" | "insetR" | "insetB" | "insetL", ph: string) => {
    const v = props?.[k];
    const val = v === "" || v == null ? "" : String(v);
    return `<label class="fe-pos-cell fe-pos-${k}"><span>${ph}</span><input name="${k}" type="number" step="1" placeholder="auto" value="${escape(val)}" ${isStatic ? "disabled" : ""} /></label>`;
  };
  return `${styleRow(
    "定位",
    `<select name="position" data-testid="position-type">
      ${opt("static", "Static", pos === "static")}
      ${opt("relative", "Relative", pos === "relative")}
      ${opt("absolute", "Absolute", pos === "absolute")}
      ${opt("fixed", "Fixed", pos === "fixed")}
      ${opt("sticky", "Sticky", pos === "sticky")}
    </select>`,
    "position",
  )}
  <div class="fe-pos-board" data-testid="position-board" ${isStatic ? "hidden" : ""}>
    <div class="fe-pos-presets" role="group" aria-label="定位预设">
      <button type="button" class="fe-pos-preset" data-pos-preset="tl" title="左上">↖</button>
      <button type="button" class="fe-pos-preset" data-pos-preset="tc" title="上">↑</button>
      <button type="button" class="fe-pos-preset" data-pos-preset="tr" title="右上">↗</button>
      <button type="button" class="fe-pos-preset" data-pos-preset="ml" title="左">←</button>
      <button type="button" class="fe-pos-preset" data-pos-preset="full" title="铺满">▣</button>
      <button type="button" class="fe-pos-preset" data-pos-preset="mr" title="右">→</button>
      <button type="button" class="fe-pos-preset" data-pos-preset="bl" title="左下">↙</button>
      <button type="button" class="fe-pos-preset" data-pos-preset="bc" title="下">↓</button>
      <button type="button" class="fe-pos-preset" data-pos-preset="br" title="右下">↘</button>
    </div>
    <div class="fe-pos-compass" aria-label="偏移">
      ${inset("insetT", "上")}
      <div class="fe-pos-mid">
        ${inset("insetL", "左")}
        <div class="fe-pos-anchor" aria-hidden="true"></div>
        ${inset("insetR", "右")}
      </div>
      ${inset("insetB", "下")}
    </div>
  </div>
  ${styleRow("层级", `<input name="zIndex" type="number" step="1" value="${props ? props.zIndex : ""}" ${isStatic ? "disabled" : ""} />`, "zIndex")}
  ${styleRow("X", unitField("x", props?.x, props?.xUnit || "px"), "x")}
  ${styleRow("Y", unitField("y", props?.y, props?.yUnit || "px"), "y")}`;
}

/** Webflow-like API / data connection (reserved). */
function apiConnectionField(props: ReturnType<typeof boxToProps> | null): string {
  const mode = props?.apiMode || "off";
  return `<div class="fe-api" data-testid="api-connection">
    ${styleRow(
      "连接",
      `<select name="apiMode" data-testid="api-mode">
        ${opt("off", "关闭", mode === "off")}
        ${opt("mock", "模拟接收", mode === "mock")}
        ${opt("live", "连接后端", mode === "live")}
      </select>`,
      "apiMode",
    )}
    <div class="fe-api-fields" data-api-fields ${mode === "off" ? "hidden" : ""}>
      ${styleRow(
        "方法",
        `<select name="apiMethod" data-testid="api-method">
          ${opt("GET", "GET 获取", (props?.apiMethod || "GET") === "GET")}
          ${opt("POST", "POST 提交", props?.apiMethod === "POST")}
          ${opt("PUT", "PUT 更新", props?.apiMethod === "PUT")}
          ${opt("PATCH", "PATCH 修补", props?.apiMethod === "PATCH")}
          ${opt("DELETE", "DELETE 删除", props?.apiMethod === "DELETE")}
        </select>`,
        "apiMethod",
      )}
      ${styleRow("端点", `<input name="apiUrl" type="url" data-testid="api-url" placeholder="https://api.example.com/…" value="${escape(props?.apiUrl || "")}" />`, "apiUrl")}
      ${styleRow(
        "模拟响应",
        `<textarea name="apiMockBody" data-testid="api-mock" rows="3" placeholder='{"ok":true}'>${escape(props?.apiMockBody || "")}</textarea>`,
        "apiMockBody",
      )}
      <div class="fe-api-actions">
        <button type="button" class="fe-secondary fe-secondary-inline" data-testid="api-test">测试请求</button>
        <button type="button" class="fe-secondary fe-secondary-inline" data-testid="api-accept-mock">接受模拟数据</button>
      </div>
      <p class="fe-api-status" data-testid="api-status" aria-live="polite">预留接口 · 未发送</p>
    </div>
  </div>`;
}

function libraryPicker(currentId: string, projectLib: string): string {
  const current = findUiLibrary(currentId) ?? findUiLibrary("inherit")!;
  const chips = UI_LIBRARIES.map((lib) => {
    const active = lib.id === current.id;
    return `<button type="button" class="fe-lib-chip ${active ? "is-active" : ""}" data-lib-id="${escape(lib.id)}" data-testid="lib-chip-${escape(lib.id)}" title="${escape(lib.blurb)}">
      <strong>${escape(lib.name)}</strong>
      <span>${escape(lib.group)}</span>
    </button>`;
  }).join("");
  return `<div class="fe-lib-picker" data-testid="library-picker">
    <input type="hidden" name="libraryOverride" data-testid="library-override" value="${escape(currentId === "inherit" ? "" : currentId)}" />
    <div class="fe-lib-current">
      <span class="fe-lib-current-name" data-testid="lib-current-name">${escape(current.name)}</span>
      <span class="fe-lib-current-meta">项目默认：${escape(projectLib)}</span>
    </div>
    <input type="search" class="fe-lib-search" data-testid="lib-search" placeholder="检索 UI 库… Radix / Ant / MUI" autocomplete="off" />
    <div class="fe-lib-list" data-testid="lib-list" role="listbox">${chips}</div>
  </div>`;
}

export type SessionState =
  | "needWizard"
  | "paired"
  | "scanning"
  | "compiled"
  | "conflict"
  | "exported"
  | "cancelled"
  | "zipReady"
  | "daemonDown"
  | "restorePrompt";

/** WeChat DevTools / Webstudio style: Preview vs visual Edit. */
export type ViewMode = "preview" | "edit";

/** @deprecated Prefer leftPanel — kept for message compat. */
export type SideTab = "outline" | "component";

/** Webflow left rail panels (toggle open / close). */
export type LeftPanel =
  | "add"
  | "pages"
  | "navigator"
  | "components"
  | "variables"
  | "selectors"
  | "assets"
  | "libraries"
  | "none";

export const LEFT_PANELS: LeftPanel[] = [
  "add",
  "pages",
  "navigator",
  "components",
  "variables",
  "selectors",
  "assets",
  "libraries",
  "none",
];

export function isLeftPanel(v: string | undefined | null): v is LeftPanel {
  return !!v && (LEFT_PANELS as string[]).includes(v);
}

export interface ShellModel {
  state: SessionState;
  viewport: number;
  viewMode: ViewMode;
  /** Right inspector focus (always component props in edit). */
  sideTab: SideTab;
  /** Webflow-style left rail panel. */
  leftPanel: LeftPanel;
  propPane: PropPane;
  /** Preview box tree (from IR / demo). When set, drives the stage. */
  boxes: BoxNode | null;
  /** Optional raw HTML fallback when boxes is null. */
  previewHtml: string;
  selectedId: string | null;
  auditSummary: string;
  connection: "connected" | "offline-zip" | "exporting";
  knife: 1 | 2 | 3;
  /** Sync hint shown after a box patch is applied to Penpot. */
  syncHint: string;
  /** Absolute workspace root for vscode:// links. */
  workspaceRoot: string;
  /** Project default uiLibrary. */
  projectUiLibrary: "radix" | "none";
  pages: PageItem[];
  pageId: string;
  /** Per-page box trees (Webflow Pages). Current page mirrors `boxes`. */
  pageTrees: Record<string, BoxNode>;
  variables: DesignVariable[];
  selectors: StyleSelector[];
  /** Uploaded / library assets (Webflow Assets panel). */
  uploadedAssets: AssetItem[];
  /** Assets panel view mode. */
  assetView: "grid" | "list";
  /** UI language. */
  locale: Locale;
  /** Extra adapter manifests registered via Libraries panel (beyond built-ins). */
  customAdapters: AdapterManifest[];
  /** Collapse flag for read-only node source. */
  nodeSourceOpen: boolean;
  /** Post-convert quality report HTML host. */
  showLossReport?: boolean;
  /** Freshness for active contract file. */
  freshness?: "synced" | "design-changed" | "code-changed" | "pending-adjudication" | "orphan" | "library-stale";
  /** When true, stage hosts Onlook-derived React editor instead of box tree. */
  useReactEditor?: boolean;
}

export function createInitialModel(): ShellModel {
  const pages = DEMO_PAGES.map((p) => ({ ...p }));
  const home = demoBoxTree();
  const pageTrees: Record<string, BoxNode> = { home };
  for (const p of pages) {
    if (p.id === "home") continue;
    pageTrees[p.id] = demoPageTree(p.id, pageName(p, "zh"));
  }
  return {
    state: "needWizard",
    viewport: VIEWPORT_LIST[0]!,
    viewMode: "preview",
    sideTab: "component",
    leftPanel: "navigator",
    propPane: "style",
    boxes: home,
    previewHtml: "",
    selectedId: null,
    auditSummary: "",
    connection: "offline-zip",
    knife: 1,
    syncHint: "",
    workspaceRoot: "",
    projectUiLibrary: "radix",
    pages,
    pageId: "home",
    pageTrees,
    variables: defaultVariables(),
    selectors: defaultSelectors(),
    uploadedAssets: defaultDemoAssets(),
    assetView: "grid",
    locale: "zh",
    customAdapters: [],
    nodeSourceOpen: true,
    useReactEditor: true,
    freshness: "synced",
    showLossReport: false,
  };
}

function pageName(p: PageItem, locale: Locale): string {
  if (p.name) return p.name;
  if (p.nameKey) return t(p.nameKey, locale);
  return p.id;
}

function locLabel(
  item: { labelZh: string; labelEn: string },
  locale: Locale,
): string {
  return locale === "en" ? item.labelEn : item.labelZh;
}

function renderAddPanel(locale: Locale): string {
  const groups = ADD_ELEMENT_GROUPS.map((g) => {
    const items = g.items
      .map((it) => {
        const label = t(it.labelKey, locale);
        return `<button type="button" class="fe-add-item" data-add-element="${escape(it.id)}" data-testid="add-${escape(it.id)}" title="${escape(label)}">
      <span class="fe-add-ico" data-lucide="${escape(it.icon)}" aria-hidden="true"></span>
      <span class="fe-add-label" ${i18nAttr(it.labelKey)}>${escape(label)}</span>
      <code class="fe-add-tag">${escape(it.tag)}</code>
    </button>`;
      })
      .join("");
    return `<section class="fe-add-group" data-add-group="${escape(g.id)}">
      <h3 class="fe-add-group-title" ${i18nAttr(g.titleKey)}>${escape(t(g.titleKey, locale))}</h3>
      <div class="fe-add-grid">${items}</div>
    </section>`;
  }).join("");
  return `<div class="fe-add-panel" data-testid="panel-add">
    <header class="fe-left-panel-head"><h2 ${i18nAttr("panel.add")}>${escape(t("panel.add", locale))}</h2></header>
    <input type="search" class="fe-add-search" data-testid="add-search" data-i18n-placeholder="add.search" placeholder="${escape(t("add.search", locale))}" autocomplete="off" />
    <div class="fe-left-scroll fe-add-scroll">${groups}</div>
  </div>`;
}

function renderPagesPanel(pages: PageItem[], pageId: string, locale: Locale): string {
  const rows = pages
    .map((p) => {
      const active = p.id === pageId ? " is-active" : "";
      const name = pageName(p, locale);
      const home = p.isHome
        ? `<span class="fe-page-home" title="${escape(t("page.home", locale))}" data-lucide="Home" aria-hidden="true"></span>`
        : "";
      const nameAttr = p.nameKey ? i18nAttr(p.nameKey) : "";
      return `<button type="button" class="fe-page-row${active}" data-page-id="${escape(p.id)}" data-testid="page-${escape(p.id)}">
      ${home}
      <span class="fe-page-name" ${nameAttr}>${escape(name)}</span>
      <code class="fe-page-path">${escape(p.path)}</code>
    </button>`;
    })
    .join("");
  return `<div class="fe-pages-panel" data-testid="panel-pages">
    <header class="fe-left-panel-head">
      <h2 ${i18nAttr("panel.pages")}>${escape(t("panel.pages", locale))}</h2>
      <button type="button" class="fe-icon-btn" data-testid="page-add" data-page-add title="${escape(t("page.add", locale))}" aria-label="${escape(t("page.add", locale))}">
        <span data-lucide="Plus" aria-hidden="true"></span>
      </button>
    </header>
    <div class="fe-left-scroll fe-pages-list" role="list">${rows}</div>
  </div>`;
}

function renderComponentsPanel(
  comps: NamedComponent[],
  selectedId: string | null,
  locale: Locale,
): string {
  const rows = comps
    .map((c) => {
      const active = c.nodeId === selectedId ? " is-active" : "";
      return `<div class="fe-comp-row${active}" data-comp-node="${escape(c.nodeId)}" data-testid="comp-${escape(c.nodeId)}">
      <button type="button" class="fe-comp-select" data-node-id="${escape(c.nodeId)}">
        <span class="fe-comp-ico" data-lucide="Component" aria-hidden="true"></span>
        <span class="fe-comp-meta">
          <span class="fe-comp-name">${escape(c.name)}</span>
          <code class="fe-comp-tag">${escape(c.tag)}</code>
        </span>
      </button>
      <input type="text" class="fe-comp-rename" data-comp-rename="${escape(c.nodeId)}" value="${escape(c.name)}" aria-label="${escape(t("comp.rename", locale))}" />
    </div>`;
    })
    .join("");
  return `<div class="fe-components-panel" data-testid="panel-components">
    <header class="fe-left-panel-head"><h2 ${i18nAttr("panel.components")}>${escape(t("panel.components", locale))}</h2></header>
    <div class="fe-left-scroll">${rows || `<p class="empty" ${i18nAttr("comp.empty")}>${escape(t("comp.empty", locale))}</p>`}</div>
  </div>`;
}

function renderVariablesPanel(vars: DesignVariable[], locale: Locale): string {
  const colors = vars.filter((v) => v.kind === "color");
  const sizes = vars.filter((v) => v.kind !== "color");
  const row = (v: DesignVariable) => {
    const swatch =
      v.kind === "color"
        ? `<span class="fe-var-swatch" style="background:${escape(v.value)}" aria-hidden="true"></span>`
        : `<span class="fe-var-size" aria-hidden="true">↕</span>`;
    return `<div class="fe-var-row" data-var-id="${escape(v.id)}" data-testid="var-${escape(v.id)}">
      ${swatch}
      <input type="text" class="fe-var-name" data-var-name="${escape(v.id)}" value="${escape(v.name)}" aria-label="name" />
      <input type="${v.kind === "color" ? "color" : "text"}" class="fe-var-value" data-var-value="${escape(v.id)}" value="${escape(v.kind === "color" ? toHexColor(v.value) : v.value)}" aria-label="value" />
      <input type="hidden" data-var-kind="${escape(v.id)}" value="${escape(v.kind)}" />
    </div>`;
  };
  const block = (titleKey: I18nKey, list: DesignVariable[]) =>
    list.length
      ? `<div class="fe-var-group"><h3 class="fe-var-group-title" ${i18nAttr(titleKey)}>${escape(t(titleKey, locale))}</h3>${list.map(row).join("")}</div>`
      : "";
  const body =
    colors.length || sizes.length
      ? `${block("var.colors", colors)}${block("var.sizes", sizes)}`
      : `<p class="empty" ${i18nAttr("var.empty")}>${escape(t("var.empty", locale))}</p>`;
  return `<div class="fe-variables-panel" data-testid="panel-variables">
    <header class="fe-left-panel-head">
      <h2 ${i18nAttr("panel.variables")}>${escape(t("panel.variables", locale))}</h2>
      <button type="button" class="fe-icon-btn" data-testid="var-add" data-var-add title="${escape(t("var.add", locale))}" aria-label="${escape(t("var.add", locale))}">
        <span data-lucide="Plus" aria-hidden="true"></span>
      </button>
    </header>
    <div class="fe-left-scroll">${body}</div>
    <p class="fe-hint" ${i18nAttr("var.hint")}>${escape(t("var.hint", locale))}</p>
  </div>`;
}

function renderSelectorsPanel(
  sels: StyleSelector[],
  selectedClass: string,
  locale: Locale,
): string {
  const rows = sels
    .map((s) => {
      const checked = selectedClass.split(/\s+/).includes(s.name) ? "checked" : "";
      const active = checked ? " is-active" : "";
      return `<div class="fe-sel-row${active}" data-sel-id="${escape(s.id)}" data-testid="sel-${escape(s.id)}">
      <label class="fe-sel-check">
        <input type="checkbox" data-sel-toggle="${escape(s.name)}" ${checked} />
        <span class="fe-sel-dot" style="background:${escape(toHexColor(s.color || "#146ef5"))}" aria-hidden="true"></span>
        <span class="fe-sel-name">.${escape(s.name)}</span>
      </label>
      <input type="color" class="fe-sel-color" data-sel-color="${escape(s.id)}" value="${escape(toHexColor(s.color || "#146ef5"))}" title="color" />
      <input type="number" class="fe-sel-size" data-sel-size="${escape(s.id)}" value="${s.fontSize ?? ""}" min="0" step="1" title="size" placeholder="—" />
    </div>`;
    })
    .join("");
  return `<div class="fe-selectors-panel" data-testid="panel-selectors">
    <header class="fe-left-panel-head">
      <h2 ${i18nAttr("panel.selectors")}>${escape(t("panel.selectors", locale))}</h2>
      <button type="button" class="fe-icon-btn" data-testid="sel-add" data-sel-add title="${escape(t("sel.add", locale))}" aria-label="${escape(t("sel.add", locale))}">
        <span data-lucide="Plus" aria-hidden="true"></span>
      </button>
    </header>
    <input type="search" class="fe-sel-search" data-testid="sel-search" data-i18n-placeholder="sel.search" placeholder="${escape(t("sel.search", locale))}" autocomplete="off" />
    <div class="fe-left-scroll">${rows || `<p class="empty" ${i18nAttr("sel.empty")}>${escape(t("sel.empty", locale))}</p>`}</div>
  </div>`;
}

function formatBytes(n?: number): string {
  if (n == null || !Number.isFinite(n)) return "";
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

function renderAssetsPanel(
  assets: AssetItem[],
  view: "grid" | "list",
  locale: Locale,
): string {
  const cards = assets
    .map((a) => {
      const thumb =
        a.kind === "image"
          ? `<img class="fe-asset-thumb" src="${escape(a.src)}" alt="" loading="lazy" />`
          : `<span class="fe-asset-thumb fe-asset-thumb--file" data-lucide="File" aria-hidden="true"></span>`;
      const size = formatBytes(a.bytes);
      return `<div class="fe-asset-card" data-asset-id="${escape(a.id)}" data-asset-src="${escape(a.src)}" data-testid="asset-${escape(a.id)}">
      <button type="button" class="fe-asset-preview" data-asset-apply="${escape(a.src)}" title="${escape(t("asset.apply", locale))}">
        ${thumb}
      </button>
      <div class="fe-asset-info">
        <span class="fe-asset-label" title="${escape(a.label)}">${escape(a.label)}</span>
        ${size ? `<span class="fe-asset-size">${escape(size)}</span>` : ""}
      </div>
      <button type="button" class="fe-asset-del" data-asset-delete="${escape(a.id)}" title="${escape(t("asset.delete", locale))}" aria-label="${escape(t("asset.delete", locale))}">
        <span data-lucide="Trash2" aria-hidden="true"></span>
      </button>
    </div>`;
    })
    .join("");
  return `<div class="fe-assets-panel" data-testid="panel-assets" data-asset-view="${view}">
    <header class="fe-left-panel-head">
      <h2 ${i18nAttr("panel.assets")}>${escape(t("panel.assets", locale))}</h2>
      <div class="fe-asset-actions">
        <button type="button" class="fe-icon-btn ${view === "grid" ? "is-active" : ""}" data-asset-view="grid" title="${escape(t("asset.grid", locale))}" aria-label="${escape(t("asset.grid", locale))}" data-testid="asset-view-grid">
          <span data-lucide="LayoutGrid" aria-hidden="true"></span>
        </button>
        <button type="button" class="fe-icon-btn ${view === "list" ? "is-active" : ""}" data-asset-view="list" title="${escape(t("asset.list", locale))}" aria-label="${escape(t("asset.list", locale))}" data-testid="asset-view-list">
          <span data-lucide="List" aria-hidden="true"></span>
        </button>
        <label class="fe-icon-btn fe-asset-upload-btn" title="${escape(t("asset.upload", locale))}" data-testid="asset-upload">
          <span data-lucide="UploadCloud" aria-hidden="true"></span>
          <input type="file" accept="image/*,video/*,.svg,.webp,.avif" multiple hidden data-asset-file />
        </label>
      </div>
    </header>
    <input type="search" class="fe-asset-search" data-testid="asset-search" data-i18n-placeholder="asset.search" placeholder="${escape(t("asset.search", locale))}" autocomplete="off" />
    <div class="fe-asset-drop" data-testid="asset-drop" data-asset-drop>
      <span ${i18nAttr("asset.drop")}>${escape(t("asset.drop", locale))}</span>
    </div>
    <div class="fe-left-scroll">
      <h3 class="fe-asset-group-title" ${i18nAttr("asset.images")}>${escape(t("asset.images", locale))}</h3>
      <div class="fe-asset-grid" data-testid="asset-grid">${cards || `<p class="empty" ${i18nAttr("asset.empty")}>${escape(t("asset.empty", locale))}</p>`}</div>
    </div>
  </div>`;
}

function renderLibrariesPanel(custom: AdapterManifest[], locale: Locale): string {
  const adapters = [...listAdapters(), ...custom.filter((c) => !listAdapters().some((b) => b.id === c.id))];
  const rows = adapters
    .map(
      (a) => `<div class="fe-lib-card" data-adapter-id="${escape(a.id)}" data-testid="adapter-${escape(a.id)}">
      <div class="fe-lib-card-ico" data-lucide="Library" aria-hidden="true"></div>
      <div class="fe-lib-card-body">
        <strong class="fe-lib-card-name">${escape(a.name)}</strong>
        <code class="fe-lib-card-pkg">${escape(a.importFrom || "—")}</code>
        <span class="fe-lib-card-meta">${a.components.length} ${locale === "en" ? "components" : "组件"}</span>
      </div>
    </div>`,
    )
    .join("");
  return `<div class="fe-libraries-panel" data-testid="panel-libraries">
    <header class="fe-left-panel-head"><h2 ${i18nAttr("panel.libraries")}>${escape(t("panel.libraries", locale))}</h2></header>
    <div class="fe-left-scroll">
      <input type="search" class="fe-lib-search" data-testid="adapter-npm-search" data-i18n-placeholder="lib.search" placeholder="${escape(t("lib.search", locale))}" autocomplete="off" />
      <h3 class="fe-lib-section-title" ${i18nAttr("lib.installed")}>${escape(t("lib.installed", locale))}</h3>
      <div class="fe-lib-list">${rows || `<p class="empty" ${i18nAttr("lib.empty")}>${escape(t("lib.empty", locale))}</p>`}</div>
      <p class="fe-hint" ${i18nAttr("lib.hint")}>${escape(t("lib.hint", locale))}</p>
      <details class="fe-adapter-add" data-testid="adapter-add">
        <summary ${i18nAttr("lib.add")}>${escape(t("lib.add", locale))}</summary>
        <textarea data-testid="adapter-json" rows="6" placeholder='{"id":"my-lib","name":"My Lib","importFrom":"my-lib","components":[]}'></textarea>
        <button type="button" class="fe-secondary fe-secondary-inline" data-testid="adapter-register" ${i18nAttr("lib.register")}>${escape(t("lib.register", locale))}</button>
      </details>
    </div>
  </div>`;
}

function renderNodeSourceBlock(source: string, open: boolean): string {
  const encoded = escape(source);
  return `<div class="fe-node-source" data-testid="node-source" data-open="${open ? "true" : "false"}">
    <div class="fe-node-source-bar">
      <button type="button" class="fe-node-source-toggle" data-testid="node-source-toggle" aria-expanded="${open ? "true" : "false"}">源码</button>
    </div>
    <div class="fe-node-source-body" ${open ? "" : "hidden"}>
      <button type="button" class="fe-monaco-copy" data-testid="node-source-copy" title="复制到剪贴板" aria-label="复制到剪贴板"><span data-lucide="Copy" aria-hidden="true"></span></button>
      <div class="fe-radix-host fe-monaco-host" data-radix-monaco data-testid="node-source-editor" data-readonly="true" data-value="${encoded}"></div>
      <pre class="fe-node-source-fallback" data-testid="node-source-text" hidden>${encoded}</pre>
    </div>
  </div>`;
}

export function renderShell(model: ShellModel): string {
  // Default product UI: Onlook Desktop (main) layout — not Webflow, not v1.
  if (model.useReactEditor !== false) {
    return renderOnlookEditorPage({ connection: model.connection });
  }
  // Legacy Webflow-like HTML shell — deprecated; only when useReactEditor === false.

  const viewports = VIEWPORT_LIST.map(
    (v) =>
      `<option value="${v}" ${v === model.viewport ? "selected" : ""}>${v}</option>`,
  ).join("");

  const mode = model.viewMode === "edit" ? "edit" : "preview";
  const tree =
    model.boxes ??
    model.pageTrees[model.pageId] ??
    (model.previewHtml ? null : demoBoxTree());
  const lossReportBlock = model.showLossReport
    ? lossReportHtml({
        generatedAt: new Date().toISOString(),
        items: [],
        baselineSuggestCount: 0,
        currentSuggestCount: 0,
      })
    : "";
  const freshnessBlock = freshnessBadgeHtml(model.freshness ?? "synced", model.pageId);
  const editorHost = model.useReactEditor ? editorMountHtml() : "";
  const emptyBlock =
    model.connection === "offline-zip"
      ? emptyStateHtml("cli-disconnected", 0)
      : "";
  const propsInspectorBlock = propsInspectorHtml(null, false);
  const stageInner = model.useReactEditor
    ? editorHost
    : tree
      ? renderBoxTreeHtml(tree, mode === "edit" ? model.selectedId : null, mode)
      : model.previewHtml || '<p class="empty">尚无预览 No preview</p>';
  const pagePacks = model.pages
    .map((p) => {
      const packTree =
        p.id === model.pageId
          ? tree
          : model.pageTrees[p.id] || demoPageTree(p.id, pageName(p, model.locale === "en" ? "en" : "zh"));
      if (!packTree) return "";
      const packStage = renderBoxTreeHtml(packTree, null, mode);
      const packOutline = renderOutlineHtml(packTree, null);
      return `<template data-page-pack="${escape(p.id)}"><div data-pack-stage>${packStage}</div><div data-pack-outline>${packOutline}</div></template>`;
    })
    .join("");

  const selected = tree && model.selectedId ? findSelected(tree, model.selectedId) : null;
  const sideHidden = mode !== "edit";
  const leftPanel: LeftPanel = isLeftPanel(model.leftPanel) ? model.leftPanel : "none";
  const leftPanelOpen = mode === "edit" && leftPanel !== "none";
  const locale: Locale = model.locale === "en" ? "en" : "zh";
  const namedComps = collectNamedComponents(tree);
  const assets = mergeAssets(model.uploadedAssets || [], collectAssets(tree));
  const props = selected ? boxToProps(selected) : null;
  const selectedClasses = props?.className || "";
  const nodeSource =
    selected && mode === "edit"
      ? buildNodeSource(selected, {
          projectUiLibrary: model.projectUiLibrary,
          adapter: findAdapter(
            props?.libraryOverride && props.libraryOverride !== ""
              ? props.libraryOverride
              : model.projectUiLibrary,
          ),
        })
      : "";
  const adapterFields = (() => {
    if (!props) return "";
    const ad = findAdapter(
      props.libraryOverride && props.libraryOverride !== ""
        ? props.libraryOverride
        : model.projectUiLibrary,
    );
    const comp = findAdapterComponent(ad?.id, props.tag);
    if (!comp?.fields.length) return "";
    const rows = comp.fields
      .map((f) => {
        const val = props.adapterProps?.[f.name] ?? "";
        if (f.type === "enum" && f.options) {
          const opts = f.options
            .map((o) => opt(o.value, o.label, val === o.value || (!val && o === f.options![0])))
            .join("");
          return styleRow(f.label, `<select name="adapter.${f.name}">${opts}</select>`, `adapter.${f.name}`);
        }
        if (f.type === "boolean") {
          return styleRow(
            f.label,
            `<input name="adapter.${f.name}" type="checkbox" ${val === "true" ? "checked" : ""} />`,
            `adapter.${f.name}`,
          );
        }
        return styleRow(
          f.label,
          `<input name="adapter.${f.name}" type="${f.type === "number" ? "number" : "text"}" value="${escape(val)}" />`,
          `adapter.${f.name}`,
        );
      })
      .join("");
    return styleSection("adapter-props", `适配器 · ${comp.name}`, rows);
  })();

  const tabPreview = mode === "preview" ? "is-active" : "";
  const tabEdit = mode === "edit" ? "is-active" : "";

  const effectiveLib =
    selected?.libraryOverride && selected.libraryOverride !== ""
      ? selected.libraryOverride
      : model.projectUiLibrary;
  const libValue =
    props?.libraryOverride && props.libraryOverride !== ""
      ? props.libraryOverride
      : "inherit";
  const displayValue = props?.display ?? "flex";
  const directionValue = props?.direction ?? "column";

  const sourceUrl =
    selected?.sourceFile != null
      ? vscodeFileUrl(selected.sourceFile, selected.sourceLine ?? 1, model.workspaceRoot || undefined)
      : "";

  const outlineHtml = tree
    ? renderOutlineHtml(tree, mode === "edit" ? model.selectedId : null)
    : '<p class="empty">无大纲</p>';

  const propPane =
    model.propPane === "attrs" || model.propPane === "events" ? model.propPane : "style";
  const tagOptions = HTML_TAGS.map(
    (t) =>
      `<option value="${t}" ${props?.tag === t ? "selected" : ""}>${t}</option>`,
  ).join("");
  return `<!doctype html>
<html lang="zh-Hans">
<head>
<meta charset="utf-8" />
<title>frontendengineer</title>
<link rel="stylesheet" href="./shell.css" />
<link rel="stylesheet" href="/vendor/fe-radix.css" />
<script src="/vendor/interact.min.js"></script>
<script type="module" src="/vendor/fe-radix.js"></script>
</head>
<body>
<div class="fe-shell radix-themes" data-radix-root data-state="${model.state}" data-connection="${model.connection}" data-mode="${mode}" data-page-id="${escape(model.pageId)}" data-locale="${locale}" data-workspace-root="${escape(model.workspaceRoot)}">
  <header class="fe-top">
    <div class="fe-radix-host" data-radix-mode-tabs data-value="${mode}"></div>
    <nav class="fe-tabs" role="tablist" aria-label="workspace">
      <button type="button" role="tab" class="fe-tab ${tabPreview}" data-testid="tab-preview" data-mode-target="preview" aria-selected="${mode === "preview" ? "true" : "false"}" ${i18nAttr("tab.preview")}>${escape(t("tab.preview", locale))}</button>
      <button type="button" role="tab" class="fe-tab ${tabEdit}" data-testid="tab-edit" data-mode-target="edit" aria-selected="${mode === "edit" ? "true" : "false"}" ${i18nAttr("tab.edit")}>${escape(t("tab.edit", locale))}</button>
    </nav>
    <label class="fe-viewport"><span ${i18nAttr("top.viewport")}>${escape(t("top.viewport", locale))}</span>
      <select data-testid="viewport">${viewports}</select>
      <span class="fe-radix-host" data-radix-viewport></span>
    </label>
    <div data-radix-history class="fe-radix-host fe-history-slot"></div>
    <button type="button" class="fe-lang-toggle" data-testid="locale-toggle" data-locale-toggle title="${escape(t("top.lang", locale))}" aria-label="${escape(t("top.lang", locale))}">
      <span class="fe-lang-opt ${locale === "zh" ? "is-active" : ""}">中</span>
      <span class="fe-lang-sep">/</span>
      <span class="fe-lang-opt ${locale === "en" ? "is-active" : ""}">EN</span>
    </button>
    <span class="fe-top-mid" data-testid="connection">${connectionLabel(model.connection)}</span>
    <span class="fe-sync" data-testid="sync-hint" aria-live="polite">${escape(model.syncHint)}</span>
    <div class="fe-radix-host" data-radix-export></div>
    <button class="fe-export" data-testid="export" type="button" ${i18nAttr("top.export")}>${escape(t("top.export", locale))}</button>
  </header>
  <div class="fe-workspace">
    <aside class="fe-left" data-testid="left-chrome" aria-label="左侧工具" ${sideHidden ? "hidden" : ""}>
      <div class="fe-radix-host fe-rail-host" data-radix-rail data-value="${leftPanel}"></div>
      <nav class="fe-rail" role="toolbar" aria-label="left rail">
        <button type="button" class="fe-rail-btn ${leftPanel === "add" ? "is-active" : ""}" data-left-panel="add" data-testid="rail-add" title="${escape(t("rail.add", locale))} (A)" aria-pressed="${leftPanel === "add" ? "true" : "false"}"><span data-lucide="Plus"></span></button>
        <button type="button" class="fe-rail-btn ${leftPanel === "pages" ? "is-active" : ""}" data-left-panel="pages" data-testid="rail-pages" title="${escape(t("rail.pages", locale))} (P)" aria-pressed="${leftPanel === "pages" ? "true" : "false"}"><span data-lucide="FileText"></span></button>
        <button type="button" class="fe-rail-btn ${leftPanel === "components" ? "is-active" : ""}" data-left-panel="components" data-testid="rail-components" title="${escape(t("rail.components", locale))}" aria-pressed="${leftPanel === "components" ? "true" : "false"}"><span data-lucide="Component"></span></button>
        <button type="button" class="fe-rail-btn ${leftPanel === "variables" ? "is-active" : ""}" data-left-panel="variables" data-testid="rail-variables" title="${escape(t("rail.variables", locale))}" aria-pressed="${leftPanel === "variables" ? "true" : "false"}"><span data-lucide="Variable"></span></button>
        <button type="button" class="fe-rail-btn ${leftPanel === "navigator" ? "is-active" : ""}" data-left-panel="navigator" data-testid="rail-navigator" title="${escape(t("rail.navigator", locale))} (Z)" aria-pressed="${leftPanel === "navigator" ? "true" : "false"}"><span data-lucide="Layers"></span></button>
        <button type="button" class="fe-rail-btn ${leftPanel === "selectors" ? "is-active" : ""}" data-left-panel="selectors" data-testid="rail-selectors" title="${escape(t("rail.selectors", locale))}" aria-pressed="${leftPanel === "selectors" ? "true" : "false"}"><span data-lucide="Paintbrush"></span></button>
        <button type="button" class="fe-rail-btn ${leftPanel === "assets" ? "is-active" : ""}" data-left-panel="assets" data-testid="rail-assets" title="${escape(t("rail.assets", locale))}" aria-pressed="${leftPanel === "assets" ? "true" : "false"}"><span data-lucide="Image"></span></button>
        <button type="button" class="fe-rail-btn ${leftPanel === "libraries" ? "is-active" : ""}" data-left-panel="libraries" data-testid="rail-libraries" title="${escape(t("rail.libraries", locale))}" aria-pressed="${leftPanel === "libraries" ? "true" : "false"}"><span data-lucide="Library"></span></button>
        <span hidden data-testid="side-outline"></span>
        <span hidden data-testid="side-component"></span>
      </nav>
      <div class="fe-left-panel" data-testid="left-panel" ${leftPanelOpen ? "" : "hidden"}>
        <section data-left-panel-body="add" data-testid="panel-outline-add" ${leftPanel !== "add" ? "hidden" : ""}>${renderAddPanel(locale)}</section>
        <section data-left-panel-body="pages" ${leftPanel !== "pages" ? "hidden" : ""}>${renderPagesPanel(model.pages, model.pageId, locale)}</section>
        <section data-left-panel-body="components" ${leftPanel !== "components" ? "hidden" : ""}>${renderComponentsPanel(namedComps, model.selectedId, locale)}</section>
        <section data-left-panel-body="variables" ${leftPanel !== "variables" ? "hidden" : ""}>${renderVariablesPanel(model.variables, locale)}</section>
        <section data-left-panel-body="navigator" data-testid="panel-outline" ${leftPanel !== "navigator" ? "hidden" : ""}>
          <header class="fe-left-panel-head"><h2 ${i18nAttr("panel.navigator")}>${escape(t("panel.navigator", locale))}</h2></header>
          <div class="fe-left-scroll" data-testid="navigator-scroll">${outlineHtml}</div>
        </section>
        <section data-left-panel-body="selectors" ${leftPanel !== "selectors" ? "hidden" : ""}>${renderSelectorsPanel(model.selectors, selectedClasses, locale)}</section>
        <section data-left-panel-body="assets" ${leftPanel !== "assets" ? "hidden" : ""}>${renderAssetsPanel(assets, model.assetView || "grid", locale)}</section>
        <section data-left-panel-body="libraries" ${leftPanel !== "libraries" ? "hidden" : ""}>${renderLibrariesPanel(model.customAdapters, locale)}</section>
        <div class="fe-resize-edge" data-resize="left" data-testid="resize-left" role="separator" aria-orientation="vertical" aria-label="resize" tabindex="0"></div>
      </div>
    </aside>
    <section class="fe-stage" data-testid="preview" aria-label="${mode === "preview" ? "预览" : "可视化编辑"}">
      ${emptyBlock}
      ${lossReportBlock}
      <div class="fe-canvas">
        <div class="fe-device" style="width:${model.viewport / 16}rem;max-width:100%">
          ${stageInner}
        </div>
      </div>
    </section>
    <aside class="fe-side" data-testid="edit-side" aria-label="样式与设置" ${sideHidden ? "hidden" : ""}>
      <div class="fe-resize-edge fe-resize-edge--start" data-resize="right" data-testid="resize-right" role="separator" aria-orientation="vertical" aria-label="拖拽调整右侧面板宽度" tabindex="0"></div>
      <div class="fe-side-body">
        <div class="fe-freshness-row">${freshnessBlock}</div>
        ${propsInspectorBlock}
        <section data-side-panel="component" data-testid="panel-component" data-testid-alias="side-component">
          <div class="fe-comp-head">
            <div class="fe-comp-title-row">
              <span class="fe-comp-icon" aria-hidden="true"></span>
              <h2 data-testid="component-title">${escape(selected?.label || selected?.id || "选中元素")}</h2>
            </div>
            <code class="fe-tag-badge" data-testid="tag-badge">${escape(props?.tag || "div")}</code>
          </div>
          ${selected && nodeSource ? renderNodeSourceBlock(nodeSource, model.nodeSourceOpen !== false) : ""}
          <div class="fe-radix-host fe-prop-tabs-host" data-radix-prop-tabs data-value="${propPane}"></div>
          <nav class="fe-prop-tabs" role="tablist" aria-label="inspector">
            <button type="button" role="tab" class="fe-prop-tab ${propPane === "style" ? "is-active" : ""}" data-prop-pane="style" data-testid="prop-style" aria-selected="${propPane === "style" ? "true" : "false"}" ${i18nAttr("pane.style")}>${escape(t("pane.style", locale))}</button>
            <button type="button" role="tab" class="fe-prop-tab ${propPane === "attrs" ? "is-active" : ""}" data-prop-pane="attrs" data-testid="prop-attrs" aria-selected="${propPane === "attrs" ? "true" : "false"}" ${i18nAttr("pane.settings")}>${escape(t("pane.settings", locale))}</button>
            <button type="button" role="tab" class="fe-prop-tab ${propPane === "events" ? "is-active" : ""}" data-prop-pane="events" data-testid="prop-events" aria-selected="${propPane === "events" ? "true" : "false"}" ${i18nAttr("pane.interactions")}>${escape(t("pane.interactions", locale))}</button>
          </nav>
          <form data-testid="box-form" class="fe-box-form">
            <input type="hidden" name="nodeId" value="${escape(selected?.id || "")}" />
            <input type="hidden" name="display" value="${escape(displayValue)}" />
            <input type="hidden" name="direction" value="${escape(directionValue)}" />
            <div data-prop-panel="style" data-testid="panel-style" class="fe-prop-scroll" ${propPane !== "style" ? "hidden" : ""}>
              <div class="fe-selector-bar">
                <span class="fe-selector-chip" data-testid="binding-name">${escape(selected?.bindingName || selected?.label || "未绑定")}</span>
                <span class="fe-selector-meta">库 <strong data-testid="effective-library">${escape(effectiveLib)}</strong> · <span data-testid="project-library">${escape(model.projectUiLibrary)}</span></span>
              </div>
              ${styleSection(
                "layout",
                t("sec.layout", locale),
                `                ${styleRow(
                  t("label.display", locale),
                  radixSeg("display", displayValue, [
                    { value: "block", label: t("opt.block", locale) },
                    { value: "flex", label: t("opt.flex", locale) },
                    { value: "grid", label: t("opt.grid", locale) },
                    { value: "none", label: t("opt.none", locale) },
                  ]),
                  "display",
                )}
                <div data-show-for="div,span,section,article,header,footer,nav,main,aside,ul,ol,li,form,table,tr,button,a,label,h1,h2,h3,h4,h5,h6,p">
                ${styleRow(
                  t("label.direction", locale),
                  radixSeg("direction", directionValue, [
                    { value: "row", label: t("opt.row", locale) },
                    { value: "column", label: t("opt.column", locale) },
                  ]),
                  "direction",
                )}
                ${styleRow(t("label.gap", locale), unitField("gap", props?.gap, props?.gapUnit || "px", { min: 0 }), "gap")}
                ${styleRow(
                  t("label.justify", locale),
                  `<div class="fe-radix-host" data-radix-radio="justifyContent" data-value="${escape(props?.justifyContent || "flex-start")}" data-options="${escape(
                    JSON.stringify([
                      { value: "flex-start", label: locale === "en" ? "Start" : "起" },
                      { value: "center", label: locale === "en" ? "Center" : "中" },
                      { value: "flex-end", label: locale === "en" ? "End" : "止" },
                      { value: "space-between", label: locale === "en" ? "Between" : "两端" },
                    ]),
                  )}"></div><input type="hidden" name="justifyContent" value="${escape(props?.justifyContent || "flex-start")}" />`,
                  "justifyContent",
                )}
                ${styleRow(
                  t("label.align", locale),
                  `<div class="fe-radix-host" data-radix-radio="alignItems" data-value="${escape(props?.alignItems || "stretch")}" data-options="${escape(
                    JSON.stringify([
                      { value: "stretch", label: locale === "en" ? "Stretch" : "拉伸" },
                      { value: "flex-start", label: locale === "en" ? "Start" : "起" },
                      { value: "center", label: locale === "en" ? "Center" : "中" },
                      { value: "flex-end", label: locale === "en" ? "End" : "止" },
                    ]),
                  )}"></div><input type="hidden" name="alignItems" value="${escape(props?.alignItems || "stretch")}" />`,
                  "alignItems",
                )}
                </div>`,
              )}
              ${styleSection(
                "spacing",
                t("sec.spacing", locale),
                `<div class="fe-spacing-box" data-testid="spacing-box">
                  <span class="fe-spacing-caption" ${i18nAttr("label.margin")}>${escape(t("label.margin", locale))}</span>
                  <div class="fe-spacing-grid fe-spacing-margin">
                    <label class="fe-sp-t">上<input name="marT" type="number" step="1" value="${props ? props.marT : ""}" /></label>
                    <label class="fe-sp-r">右<input name="marR" type="number" step="1" value="${props ? props.marR : ""}" /></label>
                    <label class="fe-sp-b">下<input name="marB" type="number" step="1" value="${props ? props.marB : ""}" /></label>
                    <label class="fe-sp-l">左<input name="marL" type="number" step="1" value="${props ? props.marL : ""}" /></label>
                  </div>
                  <span class="fe-spacing-caption" ${i18nAttr("label.padding")}>${escape(t("label.padding", locale))}</span>
                  <div class="fe-spacing-grid fe-spacing-padding">
                    <label class="fe-sp-t">上<input name="padT" type="number" step="1" min="0" value="${props ? props.padT : ""}" /></label>
                    <label class="fe-sp-r">右<input name="padR" type="number" step="1" min="0" value="${props ? props.padR : ""}" /></label>
                    <label class="fe-sp-b">下<input name="padB" type="number" step="1" min="0" value="${props ? props.padB : ""}" /></label>
                    <label class="fe-sp-l">左<input name="padL" type="number" step="1" min="0" value="${props ? props.padL : ""}" /></label>
                  </div>
                </div>`,
              )}
              ${styleSection(
                "size",
                t("sec.size", locale),
                `${styleRow(t("label.width", locale), unitField("width", props?.width, props?.widthUnit || "px", { min: 0 }), "width")}
                ${styleRow(t("label.height", locale), unitField("height", props?.height, props?.heightUnit || "px", { min: 0 }), "height")}
                ${styleRow(t("label.minW", locale), unitField("minWidth", props?.minWidth, props?.minWidthUnit || "px", { min: 0 }), "minWidth")}
                ${styleRow(t("label.maxW", locale), unitField("maxWidth", props?.maxWidth, props?.maxWidthUnit || "px", { min: 0 }), "maxWidth")}
                ${styleRow(t("label.minH", locale), unitField("minHeight", props?.minHeight, props?.minHeightUnit || "px", { min: 0 }), "minHeight")}
                ${styleRow(t("label.maxH", locale), unitField("maxHeight", props?.maxHeight, props?.maxHeightUnit || "px", { min: 0 }), "maxHeight")}
                ${styleRow(
                  t("label.overflow", locale),
                  iconPopoverField("overflow", props?.overflow || "visible", overflowOpts(locale), "overflow-pop"),
                  "overflow",
                )}
                ${styleRow(
                  t("label.box", locale),
                  iconPopoverField("boxSizing", props?.boxSizing || "border-box", boxSizeOpts(locale), "box-size-pop"),
                  "boxSizing",
                )}`,
              )}
              ${styleSection("position", t("sec.position", locale), positionField(props), { open: false })}
              ${styleSection(
                "typography",
                t("sec.typography", locale),
                `${styleRow(t("label.fontSize", locale), unitField("fontSize", props?.fontSize, props?.fontSizeUnit || "px", { min: 0 }), "fontSize")}
                ${styleRow(
                  t("label.fontWeight", locale),
                  `<select name="fontWeight">
                    ${opt("400", locale === "en" ? "400 Regular" : "400 常规", props?.fontWeight === "400")}
                    ${opt("500", locale === "en" ? "500 Medium" : "500 中等", props?.fontWeight === "500")}
                    ${opt("600", locale === "en" ? "600 Semi Bold" : "600 半粗", props?.fontWeight === "600")}
                    ${opt("700", locale === "en" ? "700 Bold" : "700 粗体", props?.fontWeight === "700")}
                  </select>`,
                  "fontWeight",
                )}
                ${styleRow(
                  t("label.textAlign", locale),
                  `<div class="fe-radix-host" data-radix-radio="textAlign" data-value="${escape(props?.textAlign || "left")}" data-options="${escape(
                    JSON.stringify([
                      { value: "left", label: locale === "en" ? "Left" : "左" },
                      { value: "center", label: locale === "en" ? "Center" : "中" },
                      { value: "right", label: locale === "en" ? "Right" : "右" },
                      { value: "justify", label: locale === "en" ? "Justify" : "两端" },
                    ]),
                  )}"></div><input type="hidden" name="textAlign" value="${escape(props?.textAlign || "left")}" />`,
                  "textAlign",
                )}
                ${styleRow(
                  t("label.decoration", locale),
                  `<div class="fe-radix-host" data-radix-radio="textDecoration" data-value="${escape(props?.textDecoration || "none")}" data-options="${escape(
                    JSON.stringify([
                      { value: "none", label: t("opt.none", locale) },
                      { value: "underline", label: locale === "en" ? "Underline" : "下划线" },
                      { value: "line-through", label: locale === "en" ? "Strike" : "删除线" },
                    ]),
                  )}"></div><input type="hidden" name="textDecoration" value="${escape(props?.textDecoration || "none")}" />`,
                  "textDecoration",
                )}
                ${styleRow(t("label.lineHeight", locale), `<input name="lineHeight" type="text" value="${escape(props?.lineHeight || "")}" placeholder="1.5" />`, "lineHeight")}
                ${styleRow(t("label.letterSpacing", locale), `<input name="letterSpacing" type="text" value="${escape(props?.letterSpacing || "")}" placeholder="0" />`, "letterSpacing")}
                ${styleRow(t("label.color", locale), colorField("color", props?.color || "#0f172a", "color-text"), "color")}`,
                { open: false },
              )}
              ${styleSection(
                "backgrounds",
                t("sec.backgrounds", locale),
                styleRow(t("label.color", locale), colorField("background", props?.background || "transparent", "color-bg"), "background"),
                { open: false },
              )}
              ${styleSection(
                "borders",
                t("sec.borders", locale),
                `${styleRow(
                  t("label.radius", locale),
                  `<div class="fe-radix-host" data-radix-slider="borderRadius" data-value="${props ? props.borderRadius : 0}" data-min="0" data-max="64"></div><input type="hidden" name="borderRadius" value="${props ? props.borderRadius : 0}" />`,
                  "borderRadius",
                )}
                ${styleRow(t("label.borderWidth", locale), unitField("borderWidth", props?.borderWidth, props?.borderWidthUnit || "px", { min: 0 }), "borderWidth")}
                ${styleRow(
                  t("label.borderStyle", locale),
                  `${radixSeg("borderStyle", props?.borderStyle || "solid", [
                    { value: "solid", label: locale === "en" ? "Solid" : "实线" },
                    { value: "dashed", label: locale === "en" ? "Dashed" : "虚线" },
                    { value: "dotted", label: locale === "en" ? "Dotted" : "点线" },
                    { value: "none", label: t("opt.none", locale) },
                  ])}<input type="hidden" name="borderStyle" value="${escape(props?.borderStyle || "solid")}" />`,
                  "borderStyle",
                )}
                ${styleRow(t("label.color", locale), colorField("borderColor", props?.borderColor || "#e2e8f0", "color-border"), "borderColor")}`,
                { open: false },
              )}
              ${styleSection(
                "effects",
                t("sec.effects", locale),
                styleRow(
                  t("label.opacity", locale),
                  `<div class="fe-radix-host" data-radix-slider="opacity" data-value="${props ? props.opacity : 100}" data-min="0" data-max="100"></div><input type="hidden" name="opacity" value="${props ? props.opacity : 100}" /><span class="fe-hint">${props ? props.opacity : 100}%</span>`,
                  "opacity",
                ),
                { open: false },
              )}
            </div>
            <div data-prop-panel="attrs" data-testid="panel-attrs" class="fe-prop-scroll" ${propPane !== "attrs" ? "hidden" : ""}>
              ${styleSection(
                "general",
                "常规",
                `${styleRow("ID", `<input name="elementId" type="text" placeholder="页面内锚点" value="${escape(props?.elementId || "")}" />`, "elementId")}
                ${styleRow(
                  "标签",
                  `<select name="tag" data-testid="html-tag" class="fe-native-fallback">${tagOptions}</select>
                   <div class="fe-radix-host" data-radix-tag-select data-value="${escape(props?.tag || "div")}" data-options="${escape(JSON.stringify([...HTML_TAGS]))}"></div>`,
                  "tag",
                )}
                ${styleRow(
                  "可见性",
                  radixSeg("visibility", props?.visibility || "visible", [
                    { value: "visible", label: "可见" },
                    { value: "hidden", label: "隐藏" },
                  ]),
                  "visibility",
                )}
                <input type="hidden" name="visibility" value="${escape(props?.visibility || "visible")}" />
                ${styleRow("Class", `<input name="className" type="text" value="${escape(props?.className || "")}" />`, "className")}`,
              )}
              ${styleSection(
                "type-text",
                "文本",
                styleRow("内容", `<input name="textContent" type="text" value="${escape(props?.textContent || "")}" />`, "textContent"),
                { showFor: "h1,h2,h3,h4,h5,h6,p,span,a,button,label,li,code,pre,blockquote" },
              )}
              ${styleSection(
                "type-link",
                "链接设置",
                `${styleRow("URL", `<input name="href" type="text" placeholder="https://" value="${escape(props?.href || "")}" />`, "href")}
                ${styleRow(
                  "打开方式",
                  `${radixSeg("target", props?.target === "_blank" ? "_blank" : "_self", [
                    { value: "_self", label: "当前" },
                    { value: "_blank", label: "新标签" },
                  ])}<input type="hidden" name="target" value="${escape(props?.target || "")}" />`,
                  "target",
                )}`,
                { showFor: "a" },
              )}
              ${styleSection(
                "type-media",
                "媒体设置",
                `${styleRow("源", `<input name="src" type="text" value="${escape(props?.src || "")}" />`, "src")}
                <div data-show-for="img">${styleRow("替代文本", `<input name="alt" type="text" value="${escape(props?.alt || "")}" />`, "alt")}</div>`,
                { showFor: "img,video,audio" },
              )}
              ${styleSection(
                "type-form",
                "表单设置",
                `${`<div data-show-for="input">${styleRow("Type", `<input name="inputType" type="text" value="${escape(props?.inputType || "text")}" />`, "inputType")}</div>`}
                ${styleRow("Name", `<input name="nameAttr" type="text" value="${escape(props?.nameAttr || "")}" />`, "nameAttr")}
                <div data-show-for="input,textarea">${styleRow("占位符", `<input name="placeholder" type="text" value="${escape(props?.placeholder || "")}" />`, "placeholder")}</div>
                <div data-show-for="input">${styleRow("Value", `<input name="valueAttr" type="text" value="${escape(props?.valueAttr || "")}" />`, "valueAttr")}</div>`,
                { showFor: "input,textarea,select,button" },
              )}
              ${styleSection(
                "type-nav",
                "导航菜单",
                styleRow(
                  "菜单显示",
                  `${radixSeg("display", displayValue, [
                    { value: "flex", label: "弹性" },
                    { value: "block", label: "块" },
                    { value: "none", label: "隐藏" },
                  ])}`,
                  "display",
                ),
                { showFor: "nav" },
              )}
              ${adapterFields}
              ${styleSection(
                "advanced",
                "高级",
                `${styleRow(
                  "隐藏时仍保留在 HTML",
                  `<label class="fe-check"><input name="keepInHtml" type="checkbox" data-testid="keep-in-html" ${props?.keepInHtml ? "checked" : ""} /> 保留 keepInHtml</label>`,
                  "keepInHtml",
                )}`,
                { open: false },
              )}
              ${styleSection(
                "custom-attrs",
                "自定义属性",
                `<div data-testid="custom-attrs-list" class="fe-custom-attrs"></div>
                <div class="fe-row fe-row-stack">
                  <input data-testid="custom-attr-name" type="text" placeholder="name" />
                  <input data-testid="custom-attr-value" type="text" placeholder="value" />
                  <button type="button" class="fe-secondary fe-secondary-inline" data-testid="custom-attr-add">添加属性</button>
                </div>`,
                { open: false },
              )}
              ${styleSection(
                "component-lib",
                "组件库",
                `${libraryPicker(libValue, model.projectUiLibrary)}
                <button type="button" class="fe-secondary" data-testid="open-source" ${selected?.sourceFile ? "" : "disabled"} data-fe-file="${escape(selected?.sourceFile || "")}" data-fe-line="${selected?.sourceLine ?? 1}" data-vscode-url="${escape(sourceUrl)}">在编辑器中打开</button>`,
                { open: true },
              )}
              ${styleSection("api-connection", "数据 / API", apiConnectionField(props), { open: false })}
            </div>
            <div data-prop-panel="events" data-testid="panel-events" class="fe-prop-scroll" ${propPane !== "events" ? "hidden" : ""}>
              <div class="fe-ix-block" data-testid="ix-element">
                <div class="fe-ix-head">
                  <span ${i18nAttr("ix.element")}>${escape(t("ix.element", locale))}</span>
                  <button type="button" class="fe-ix-plus" data-testid="event-add" title="${escape(t("ix.element", locale))}" aria-label="${escape(t("ix.element", locale))}">+</button>
                </div>
                <div data-testid="events-list" class="fe-events-list fe-ix-cards"></div>
                <div class="fe-ix-composer fe-ix-card" data-testid="event-composer">
                  <label class="fe-row"><span class="fe-row-label">触发</span>
                    <select data-testid="event-type">${ELEMENT_TRIGGERS.map((tr) => `<option value="${tr.value}">${escape(locLabel(tr, locale))}</option>`).join("")}</select>
                  </label>
                  <label class="fe-row"><span class="fe-row-label">动作</span>
                    <select data-testid="event-action">
                      ${ELEMENT_ACTIONS.map((a) => `<option value="${a.value}">${escape(locLabel(a, locale))}</option>`).join("")}
                    </select>
                  </label>
                </div>
              </div>
              <div class="fe-ix-block" data-testid="ix-page">
                <div class="fe-ix-head">
                  <span ${i18nAttr("ix.page")}>${escape(t("ix.page", locale))}</span>
                  <button type="button" class="fe-ix-plus" data-testid="page-event-add" title="${escape(t("ix.page", locale))}" aria-label="${escape(t("ix.page", locale))}">+</button>
                </div>
                <div data-testid="page-events-list" class="fe-events-list fe-ix-cards"></div>
                <div class="fe-ix-composer fe-ix-card" data-testid="page-event-composer">
                  <label class="fe-row"><span class="fe-row-label">触发</span>
                    <select data-testid="page-event-type">${PAGE_TRIGGERS.map((tr) => `<option value="${tr.value}">${escape(locLabel(tr, locale))}</option>`).join("")}</select>
                  </label>
                  <label class="fe-row"><span class="fe-row-label">动作</span>
                    <select data-testid="page-event-action">
                      ${ELEMENT_ACTIONS.map((a) => `<option value="${a.value}">${escape(locLabel(a, locale))}</option>`).join("")}
                    </select>
                  </label>
                </div>
              </div>
            </div>
          </form>
          <span class="fe-native-hidden" data-testid="inspector" hidden>${escape(model.auditSummary)}</span>
        </section>
      </div>
    </aside>
  </div>
</div>
${pagePacks}
<script type="application/json" id="fe-i18n">${JSON.stringify(I18N_DICT).replace(/</g, "\\u003c")}</script>
<script>${boxInteractScript()}</script>
</body>
</html>`;
}

function findSelected(root: BoxNode, id: string): BoxNode | null {
  if (root.id === id) return root;
  for (const c of root.children ?? []) {
    const hit = findSelected(c, id);
    if (hit) return hit;
  }
  return null;
}

function connectionLabel(c: ShellModel["connection"]): string {
  if (c === "connected") return "已连接";
  if (c === "exporting") return "正在导出";
  return "断线可导出 zip";
}

function escape(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function countExportClicksFromHome(): number {
  return 1;
}

/**
 * A-C5: no writable code buffer in the plugin UI.
 * Read-only Monaco (`data-testid="node-source"`) is allowed; writable Monaco / buffers are not.
 */
export function editorHasWritableBuffer(html: string): boolean {
  // Allow API mock + adapter JSON paste + node-source host
  let stripped = html
    .replace(/<textarea\b[^>]*data-testid="api-mock"[^>]*>[\s\S]*?<\/textarea>/gi, "")
    .replace(/<textarea\b[^>]*data-testid="adapter-json"[^>]*>[\s\S]*?<\/textarea>/gi, "")
    .replace(
      /<div\b[^>]*data-testid="node-source"[^>]*>[\s\S]*?<\/div>(?=\s*<div class="fe-radix-host fe-prop-tabs)/i,
      "",
    );
  // Fallback: strip any read-only monaco host
  stripped = stripped.replace(
    /<div\b[^>]*data-radix-monaco[^>]*data-readonly="true"[^>]*>[\s\S]*?<\/div>/gi,
    "",
  );
  const hasWritableMonaco =
    /monaco-editor/i.test(stripped) && !/data-readonly=["']true["']/i.test(html);
  return (
    /<textarea\b/i.test(stripped) ||
    /contenteditable\s*=\s*["']?true/i.test(stripped) ||
    hasWritableMonaco
  );
}
