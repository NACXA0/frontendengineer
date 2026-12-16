/** HTML element catalog — Webflow-like type-specific property panels. */

export const HTML_TAGS = [
  "div",
  "span",
  "section",
  "article",
  "header",
  "footer",
  "nav",
  "main",
  "aside",
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
  "p",
  "a",
  "button",
  "img",
  "ul",
  "ol",
  "li",
  "form",
  "input",
  "textarea",
  "select",
  "label",
  "video",
  "audio",
  "table",
  "tr",
  "th",
  "td",
  "code",
  "pre",
  "blockquote",
] as const;

export type HtmlTag = (typeof HTML_TAGS)[number];

/** Maps to Webflow right-sidebar: Style | Settings | Interactions */
export type PropPane = "style" | "attrs" | "events";

/** @deprecated Prefer i18n keys pane.style / pane.settings / pane.interactions */
export const PROP_PANE_LABELS: Record<PropPane, string> = {
  style: "样式",
  attrs: "设置",
  events: "交互",
};

export interface EventBinding {
  type: string;
  action: string;
}

export interface CustomAttr {
  name: string;
  value: string;
}

/** Element-trigger style events (Webflow Interactions ≈ element triggers). */
export const EVENT_TYPES = [
  "click",
  "dblclick",
  "mouseenter",
  "mouseleave",
  "mousedown",
  "mouseup",
  "focus",
  "blur",
  "submit",
  "change",
  "input",
  "scroll",
] as const;

/** Primary element triggers shown in Interactions cards (Webflow-aligned). */
export const ELEMENT_TRIGGERS = [
  { value: "click", labelZh: "单击", labelEn: "Click" },
  { value: "mouseenter", labelZh: "悬停进入", labelEn: "Mouseenter" },
  { value: "mouseleave", labelZh: "悬停离开", labelEn: "Mouseleave" },
  { value: "focus", labelZh: "聚焦", labelEn: "Focus" },
] as const;

export const ELEMENT_ACTIONS = [
  { value: "show", labelZh: "显示", labelEn: "Show" },
  { value: "hide", labelZh: "隐藏", labelEn: "Hide" },
  { value: "opacity", labelZh: "不透明度", labelEn: "Opacity" },
  { value: "navigate", labelZh: "跳转", labelEn: "Navigate" },
] as const;

/** Page-level triggers (page load only this round). */
export const PAGE_TRIGGERS = [
  { value: "pageload", labelZh: "页面加载", labelEn: "Page load" },
] as const;

export type SettingsFieldKind = "text" | "number" | "boolean" | "enum" | "url";

export interface SettingsFieldDef {
  name: string;
  label: string;
  kind: SettingsFieldKind;
  options?: { value: string; label: string }[];
}

/** Per-tag settings fields (Settings pane). */
export const SETTINGS_BY_TAG: Record<string, SettingsFieldDef[]> = {
  "*": [
    { name: "elementId", label: "标识 ID", kind: "text" },
    { name: "className", label: "类名 Class", kind: "text" },
    {
      name: "visibility",
      label: "可见性 Visibility",
      kind: "enum",
      options: [
        { value: "visible", label: "可见 Visible" },
        { value: "hidden", label: "隐藏 Hidden" },
      ],
    },
  ],
  a: [
    { name: "href", label: "链接 URL", kind: "url" },
    {
      name: "target",
      label: "打开方式 Target",
      kind: "enum",
      options: [
        { value: "", label: "当前窗口 Same tab" },
        { value: "_blank", label: "新标签页 _blank" },
      ],
    },
  ],
  img: [
    { name: "src", label: "源地址 Src", kind: "url" },
    { name: "alt", label: "替代文本 Alt", kind: "text" },
  ],
  video: [{ name: "src", label: "源地址 Src", kind: "url" }],
  audio: [{ name: "src", label: "源地址 Src", kind: "url" }],
  button: [{ name: "textContent", label: "文案 Text", kind: "text" }],
  input: [
    { name: "inputType", label: "类型 Type", kind: "text" },
    { name: "nameAttr", label: "名称 Name", kind: "text" },
    { name: "placeholder", label: "占位符 Placeholder", kind: "text" },
    { name: "valueAttr", label: "值 Value", kind: "text" },
  ],
  textarea: [
    { name: "nameAttr", label: "名称 Name", kind: "text" },
    { name: "placeholder", label: "占位符 Placeholder", kind: "text" },
  ],
  select: [{ name: "nameAttr", label: "名称 Name", kind: "text" }],
  label: [{ name: "textContent", label: "文案 Text", kind: "text" }],
  form: [{ name: "nameAttr", label: "名称 Name", kind: "text" }],
  nav: [
    {
      name: "navDisplay",
      label: "菜单显示 Display",
      kind: "enum",
      options: [
        { value: "flex", label: "弹性 Flex" },
        { value: "block", label: "块 Block" },
        { value: "none", label: "隐藏 None" },
      ],
    },
  ],
};

/** Style fields listed per section for catalog consumers / tests. */
export const STYLE_FIELDS_BY_SECTION: Record<string, string[]> = {
  layout: ["display", "direction", "gap", "align", "justify"],
  spacing: ["marT", "marR", "marB", "marL", "padT", "padR", "padB", "padL"],
  size: ["width", "height", "overflow", "minW", "maxW", "minH", "maxH"],
  position: ["position", "insetT", "insetR", "insetB", "insetL", "zIndex", "x", "y"],
  typography: ["fontSize", "fontWeight", "textAlign", "color", "lineHeight", "letterSpacing", "textDecoration"],
  backgrounds: ["background"],
  borders: ["borderRadius", "borderWidth", "borderColor", "borderStyle"],
  effects: ["opacity"],
};

export function settingsForTag(tag: string): SettingsFieldDef[] {
  return [...(SETTINGS_BY_TAG["*"] ?? []), ...(SETTINGS_BY_TAG[tag] ?? [])];
}

export const STYLE_SECTIONS = [
  "layout",
  "spacing",
  "size",
  "position",
  "typography",
  "backgrounds",
  "borders",
  "effects",
] as const;

/** Which style sections apply to which tags (Webflow-like relevance). `*` = all. */
export const STYLE_SECTION_SHOW_FOR: Record<(typeof STYLE_SECTIONS)[number], string> = {
  layout: "*",
  spacing: "*",
  size: "*",
  position: "*",
  typography:
    "h1,h2,h3,h4,h5,h6,p,span,a,button,label,li,code,pre,blockquote,input,textarea,th,td",
  backgrounds: "*",
  borders: "*",
  effects: "*",
};

export function isContainerTag(tag: HtmlTag): boolean {
  return ![
    "img",
    "input",
    "br",
    "hr",
    "video",
    "audio",
  ].includes(tag as string);
}

export function isTextishTag(tag: HtmlTag): boolean {
  return [
    "h1",
    "h2",
    "h3",
    "h4",
    "h5",
    "h6",
    "p",
    "span",
    "a",
    "button",
    "label",
    "li",
    "code",
    "pre",
    "blockquote",
    "input",
    "textarea",
    "th",
    "td",
  ].includes(tag);
}

/** Flex direction / gap — hide on replaced media / void-like tags. */
export function isLayoutContainerTag(tag: HtmlTag): boolean {
  return !["img", "input", "br", "hr", "video", "audio"].includes(tag);
}

export function isLinkTag(tag: HtmlTag): boolean {
  return tag === "a";
}

export function isMediaTag(tag: HtmlTag): boolean {
  return tag === "img" || tag === "video" || tag === "audio";
}

export function isFormControlTag(tag: HtmlTag): boolean {
  return tag === "input" || tag === "textarea" || tag === "select" || tag === "button";
}

export function defaultTagForLabel(label?: string): HtmlTag {
  const n = (label || "").toLowerCase();
  if (n.includes("button") || n === "cta") return "button";
  if (n.includes("title") || n.startsWith("h")) return "h2";
  if (n.includes("card")) return "article";
  if (n.includes("hero")) return "header";
  if (n === "page" || n.includes("page")) return "section";
  if (n.includes("nav")) return "nav";
  if (n.includes("img") || n.includes("image")) return "img";
  if (n.includes("link")) return "a";
  return "div";
}
