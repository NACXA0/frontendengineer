/**
 * Webflow-era inspector catalog — lifted from packages/plugin/src/ui/htmlCatalog.ts
 * Labels are i18n keys (MessageKey) so locale switches cover select options too.
 */

export type InspectorPane = "style" | "attrs" | "events";

export const LENGTH_UNITS = [
  { value: "px", label: "PX" },
  { value: "%", label: "%" },
  { value: "em", label: "EM" },
  { value: "rem", label: "REM" },
  { value: "vw", label: "VW" },
  { value: "vh", label: "VH" },
  { value: "auto", label: "AUTO" },
] as const;

export type SettingsFieldKind = "text" | "number" | "boolean" | "enum" | "url" | "textarea";

export interface SettingsOptionDef {
  value: string;
  /** i18n MessageKey */
  labelKey: string;
}

export interface SettingsFieldDef {
  name: string;
  /** i18n MessageKey */
  labelKey: string;
  kind: SettingsFieldKind;
  options?: SettingsOptionDef[];
}

/** Tags that expose editable text content (Webflow Settings › Text). */
export const TEXT_CONTENT_TAGS =
  "h1,h2,h3,h4,h5,h6,p,span,a,button,label,li,code,pre,blockquote,th,td,strong,em,small,figcaption,legend,summary,option,dt,dd,cite,mark,time,abbr".split(
    ",",
  );

const TEXT_CONTENT_FIELD: SettingsFieldDef = {
  name: "textContent",
  labelKey: "inspector.field.textContent",
  kind: "textarea",
};

const TITLE_FIELD: SettingsFieldDef = {
  name: "titleAttr",
  labelKey: "inspector.field.titleAttr",
  kind: "text",
};

const ARIA_LABEL_FIELD: SettingsFieldDef = {
  name: "ariaLabel",
  labelKey: "inspector.field.ariaLabel",
  kind: "text",
};

function withTextContent(extra: SettingsFieldDef[] = []): SettingsFieldDef[] {
  return [TEXT_CONTENT_FIELD, ...extra];
}

const LIST_STYLE: SettingsFieldDef = {
  name: "listStyleType",
  labelKey: "inspector.field.listStyleType",
  kind: "enum",
  options: [
    { value: "disc", labelKey: "inspector.opt.listDisc" },
    { value: "circle", labelKey: "inspector.opt.listCircle" },
    { value: "square", labelKey: "inspector.opt.listSquare" },
    { value: "decimal", labelKey: "inspector.opt.listDecimal" },
    { value: "none", labelKey: "inspector.opt.listNone" },
  ],
};

export const SETTINGS_BY_TAG: Record<string, SettingsFieldDef[]> = {
  "*": [
    { name: "elementId", labelKey: "inspector.field.elementId", kind: "text" },
    { name: "className", labelKey: "inspector.field.className", kind: "text" },
    {
      name: "visibility",
      labelKey: "inspector.field.visibility",
      kind: "enum",
      options: [
        { value: "visible", labelKey: "inspector.opt.visible" },
        { value: "hidden", labelKey: "inspector.opt.hidden" },
      ],
    },
    TITLE_FIELD,
    ARIA_LABEL_FIELD,
  ],
  // Textish — content first (Webflow)
  h1: withTextContent(),
  h2: withTextContent(),
  h3: withTextContent(),
  h4: withTextContent(),
  h5: withTextContent(),
  h6: withTextContent(),
  p: withTextContent(),
  span: withTextContent(),
  strong: withTextContent(),
  em: withTextContent(),
  small: withTextContent(),
  mark: withTextContent(),
  cite: withTextContent(),
  abbr: withTextContent([{ name: "titleAttr", labelKey: "inspector.field.titleAttr", kind: "text" }]),
  time: withTextContent([
    { name: "dateTime", labelKey: "inspector.field.dateTime", kind: "text" },
  ]),
  li: withTextContent(),
  dt: withTextContent(),
  dd: withTextContent(),
  code: withTextContent(),
  pre: withTextContent(),
  blockquote: withTextContent([
    { name: "citeUrl", labelKey: "inspector.field.citeUrl", kind: "url" },
  ]),
  th: withTextContent([
    {
      name: "scope",
      labelKey: "inspector.field.scope",
      kind: "enum",
      options: [
        { value: "col", labelKey: "inspector.opt.scopeCol" },
        { value: "row", labelKey: "inspector.opt.scopeRow" },
        { value: "colgroup", labelKey: "inspector.opt.scopeColgroup" },
        { value: "rowgroup", labelKey: "inspector.opt.scopeRowgroup" },
      ],
    },
  ]),
  td: withTextContent([
    { name: "colSpan", labelKey: "inspector.field.colSpan", kind: "number" },
    { name: "rowSpan", labelKey: "inspector.field.rowSpan", kind: "number" },
  ]),
  figcaption: withTextContent(),
  legend: withTextContent(),
  summary: withTextContent(),
  option: withTextContent([
    { name: "valueAttr", labelKey: "inspector.field.valueAttr", kind: "text" },
    { name: "disabled", labelKey: "inspector.field.disabled", kind: "boolean" },
  ]),
  label: withTextContent([
    { name: "htmlFor", labelKey: "inspector.field.htmlFor", kind: "text" },
  ]),
  button: withTextContent([
    {
      name: "buttonType",
      labelKey: "inspector.field.buttonType",
      kind: "enum",
      options: [
        { value: "button", labelKey: "inspector.opt.btnButton" },
        { value: "submit", labelKey: "inspector.opt.btnSubmit" },
        { value: "reset", labelKey: "inspector.opt.btnReset" },
      ],
    },
    { name: "disabled", labelKey: "inspector.field.disabled", kind: "boolean" },
  ]),
  a: withTextContent([
    { name: "href", labelKey: "inspector.field.href", kind: "url" },
    {
      name: "target",
      labelKey: "inspector.field.target",
      kind: "enum",
      options: [
        { value: "", labelKey: "inspector.opt.targetSelf" },
        { value: "_blank", labelKey: "inspector.opt.targetBlank" },
      ],
    },
    { name: "rel", labelKey: "inspector.field.rel", kind: "text" },
  ]),
  img: [
    { name: "src", labelKey: "inspector.field.src", kind: "url" },
    { name: "alt", labelKey: "inspector.field.alt", kind: "text" },
    {
      name: "objectFit",
      labelKey: "inspector.field.objectFit",
      kind: "enum",
      options: [
        { value: "cover", labelKey: "inspector.opt.fitCover" },
        { value: "contain", labelKey: "inspector.opt.fitContain" },
        { value: "fill", labelKey: "inspector.opt.fitFill" },
        { value: "none", labelKey: "inspector.opt.fitNone" },
      ],
    },
    { name: "loading", labelKey: "inspector.field.loading", kind: "enum", options: [
      { value: "lazy", labelKey: "inspector.opt.loadingLazy" },
      { value: "eager", labelKey: "inspector.opt.loadingEager" },
    ]},
  ],
  picture: [],
  source: [
    { name: "src", labelKey: "inspector.field.src", kind: "url" },
    { name: "srcSet", labelKey: "inspector.field.srcSet", kind: "text" },
    { name: "media", labelKey: "inspector.field.media", kind: "text" },
    { name: "typeAttr", labelKey: "inspector.field.typeAttr", kind: "text" },
  ],
  video: [
    { name: "src", labelKey: "inspector.field.src", kind: "url" },
    { name: "poster", labelKey: "inspector.field.poster", kind: "url" },
    { name: "controls", labelKey: "inspector.field.controls", kind: "boolean" },
    { name: "autoplay", labelKey: "inspector.field.autoplay", kind: "boolean" },
    { name: "loop", labelKey: "inspector.field.loop", kind: "boolean" },
    { name: "muted", labelKey: "inspector.field.muted", kind: "boolean" },
  ],
  audio: [
    { name: "src", labelKey: "inspector.field.src", kind: "url" },
    { name: "controls", labelKey: "inspector.field.controls", kind: "boolean" },
    { name: "autoplay", labelKey: "inspector.field.autoplay", kind: "boolean" },
    { name: "loop", labelKey: "inspector.field.loop", kind: "boolean" },
  ],
  iframe: [
    { name: "src", labelKey: "inspector.field.src", kind: "url" },
    { name: "titleAttr", labelKey: "inspector.field.titleAttr", kind: "text" },
    { name: "allow", labelKey: "inspector.field.allow", kind: "text" },
    { name: "sandbox", labelKey: "inspector.field.sandbox", kind: "text" },
  ],
  canvas: [
    { name: "widthAttr", labelKey: "inspector.field.widthAttr", kind: "number" },
    { name: "heightAttr", labelKey: "inspector.field.heightAttr", kind: "number" },
  ],
  svg: [
    { name: "viewBox", labelKey: "inspector.field.viewBox", kind: "text" },
    ARIA_LABEL_FIELD,
  ],
  input: [
    {
      name: "inputType",
      labelKey: "inspector.field.inputType",
      kind: "enum",
      options: [
        { value: "text", labelKey: "inspector.opt.inputText" },
        { value: "email", labelKey: "inspector.opt.inputEmail" },
        { value: "password", labelKey: "inspector.opt.inputPassword" },
        { value: "number", labelKey: "inspector.opt.inputNumber" },
        { value: "search", labelKey: "inspector.opt.inputSearch" },
        { value: "tel", labelKey: "inspector.opt.inputTel" },
        { value: "url", labelKey: "inspector.opt.inputUrl" },
        { value: "checkbox", labelKey: "inspector.opt.inputCheckbox" },
        { value: "radio", labelKey: "inspector.opt.inputRadio" },
        { value: "file", labelKey: "inspector.opt.inputFile" },
        { value: "hidden", labelKey: "inspector.opt.inputHidden" },
        { value: "date", labelKey: "inspector.opt.inputDate" },
        { value: "range", labelKey: "inspector.opt.inputRange" },
      ],
    },
    { name: "nameAttr", labelKey: "inspector.field.nameAttr", kind: "text" },
    { name: "placeholder", labelKey: "inspector.field.placeholder", kind: "text" },
    { name: "valueAttr", labelKey: "inspector.field.valueAttr", kind: "text" },
    { name: "required", labelKey: "inspector.field.required", kind: "boolean" },
    { name: "disabled", labelKey: "inspector.field.disabled", kind: "boolean" },
    { name: "checked", labelKey: "inspector.field.checked", kind: "boolean" },
  ],
  textarea: [
    { name: "nameAttr", labelKey: "inspector.field.nameAttr", kind: "text" },
    { name: "placeholder", labelKey: "inspector.field.placeholder", kind: "text" },
    { name: "textContent", labelKey: "inspector.field.textContent", kind: "textarea" },
    { name: "rowsAttr", labelKey: "inspector.field.rowsAttr", kind: "number" },
    { name: "required", labelKey: "inspector.field.required", kind: "boolean" },
    { name: "disabled", labelKey: "inspector.field.disabled", kind: "boolean" },
  ],
  select: [
    { name: "nameAttr", labelKey: "inspector.field.nameAttr", kind: "text" },
    { name: "multiple", labelKey: "inspector.field.multiple", kind: "boolean" },
    { name: "required", labelKey: "inspector.field.required", kind: "boolean" },
    { name: "disabled", labelKey: "inspector.field.disabled", kind: "boolean" },
  ],
  form: [
    { name: "nameAttr", labelKey: "inspector.field.nameAttr", kind: "text" },
    {
      name: "formMethod",
      labelKey: "inspector.field.formMethod",
      kind: "enum",
      options: [
        { value: "get", labelKey: "inspector.opt.methodGet" },
        { value: "post", labelKey: "inspector.opt.methodPost" },
      ],
    },
    { name: "action", labelKey: "inspector.field.formAction", kind: "url" },
  ],
  fieldset: [
    { name: "disabled", labelKey: "inspector.field.disabled", kind: "boolean" },
    { name: "nameAttr", labelKey: "inspector.field.nameAttr", kind: "text" },
  ],
  nav: [
    {
      name: "navDisplay",
      labelKey: "inspector.field.navDisplay",
      kind: "enum",
      options: [
        { value: "flex", labelKey: "inspector.opt.displayFlex" },
        { value: "block", labelKey: "inspector.opt.displayBlock" },
        { value: "none", labelKey: "inspector.opt.displayNone" },
      ],
    },
  ],
  ul: [LIST_STYLE],
  ol: [
    LIST_STYLE,
    { name: "startAttr", labelKey: "inspector.field.startAttr", kind: "number" },
  ],
  dl: [],
  table: [
    { name: "summaryAttr", labelKey: "inspector.field.summaryAttr", kind: "text" },
  ],
  thead: [],
  tbody: [],
  tfoot: [],
  tr: [],
  caption: withTextContent(),
  figure: [],
  details: [
    { name: "openAttr", labelKey: "inspector.field.openAttr", kind: "boolean" },
  ],
  hr: [],
  br: [],
  div: [],
  section: [],
  article: [],
  header: [],
  footer: [],
  main: [],
  aside: [],
};

export function settingsForTag(tag: string): SettingsFieldDef[] {
  const t = tag.toLowerCase();
  const specific = SETTINGS_BY_TAG[t] ?? [];
  const common = SETTINGS_BY_TAG["*"] ?? [];
  // Fallback: any textish tag not listed still gets content
  const extras =
    !SETTINGS_BY_TAG[t] && TEXT_CONTENT_TAGS.includes(t) ? [TEXT_CONTENT_FIELD] : specific;
  // Text content first (Webflow: content is the primary setting for textish tags).
  const content = extras.filter((f) => f.name === "textContent");
  const rest = extras.filter((f) => f.name !== "textContent");
  if (content.length || TEXT_CONTENT_TAGS.includes(t)) {
    return [...(content.length ? content : [TEXT_CONTENT_FIELD]), ...common, ...rest];
  }
  return [...common, ...rest];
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

export type StyleSection = (typeof STYLE_SECTIONS)[number];

/** Which style sections apply to which tags (Webflow-like relevance). */
export const STYLE_SECTION_SHOW_FOR: Record<StyleSection, string> = {
  layout: "*",
  spacing: "*",
  size: "*",
  position: "*",
  typography: TEXT_CONTENT_TAGS.concat(["input", "textarea", "caption"]).join(","),
  backgrounds: "*",
  borders: "*",
  effects: "*",
};

export function sectionVisibleForTag(section: StyleSection, tag: string): boolean {
  const show = STYLE_SECTION_SHOW_FOR[section];
  if (show === "*") return true;
  return show.split(",").includes(tag.toLowerCase());
}

export function isTextContentTag(tag: string): boolean {
  return TEXT_CONTENT_TAGS.includes(tag.toLowerCase());
}

export const DISPLAY_OPTIONS = [
  { value: "block", labelKey: "inspector.opt.displayBlock" },
  { value: "flex", labelKey: "inspector.opt.displayFlex" },
  { value: "grid", labelKey: "inspector.opt.displayGrid" },
  { value: "inline-flex", labelKey: "inspector.opt.displayInlineFlex" },
  { value: "inline-block", labelKey: "inspector.opt.displayInlineBlock" },
  { value: "none", labelKey: "inspector.opt.displayNone" },
] as const;

export const POSITION_OPTIONS = [
  { value: "static", labelKey: "inspector.opt.posStatic" },
  { value: "relative", labelKey: "inspector.opt.posRelative" },
  { value: "absolute", labelKey: "inspector.opt.posAbsolute" },
  { value: "fixed", labelKey: "inspector.opt.posFixed" },
  { value: "sticky", labelKey: "inspector.opt.posSticky" },
] as const;

export const FONT_WEIGHT_OPTIONS = [
  { value: "300", labelKey: "inspector.opt.weightLight" },
  { value: "400", labelKey: "inspector.opt.weightRegular" },
  { value: "500", labelKey: "inspector.opt.weightMedium" },
  { value: "600", labelKey: "inspector.opt.weightSemibold" },
  { value: "700", labelKey: "inspector.opt.weightBold" },
] as const;

export const TEXT_ALIGN_OPTIONS = [
  { value: "left", labelKey: "inspector.opt.alignLeft" },
  { value: "center", labelKey: "inspector.opt.alignCenter" },
  { value: "right", labelKey: "inspector.opt.alignRight" },
  { value: "justify", labelKey: "inspector.opt.alignJustify" },
] as const;

export const ELEMENT_TRIGGERS = [
  { value: "click", labelKey: "inspector.opt.triggerClick" },
  { value: "mouseenter", labelKey: "inspector.opt.triggerEnter" },
  { value: "mouseleave", labelKey: "inspector.opt.triggerLeave" },
  { value: "focus", labelKey: "inspector.opt.triggerFocus" },
] as const;

export const ELEMENT_ACTIONS = [
  { value: "show", labelKey: "inspector.opt.actionShow" },
  { value: "hide", labelKey: "inspector.opt.actionHide" },
  { value: "opacity", labelKey: "inspector.opt.actionOpacity" },
  { value: "navigate", labelKey: "inspector.opt.actionNavigate" },
] as const;

/** Parse common attrs from outerHTML snippet for Settings seeding. */
export function attrsFromSnippet(snippet: string | undefined, tag: string): Record<string, string> {
  if (!snippet) return {};
  const out: Record<string, string> = {};
  const pull = (attr: string, key = attr) => {
    const re = new RegExp(`${attr}=["']([^"']*)["']`, "i");
    const m = snippet.match(re);
    if (m) out[key] = m[1];
  };
  pull("id", "elementId");
  pull("class", "className");
  pull("href");
  pull("target");
  pull("rel");
  pull("src");
  pull("alt");
  pull("placeholder");
  pull("name", "nameAttr");
  pull("value", "valueAttr");
  pull("type", tag === "input" ? "inputType" : tag === "button" ? "buttonType" : "typeAttr");
  pull("for", "htmlFor");
  pull("action");
  pull("method", "formMethod");
  pull("poster");
  pull("title", "titleAttr");
  pull("aria-label", "ariaLabel");
  pull("datetime", "dateTime");
  pull("cite", "citeUrl");
  pull("viewBox");
  pull("colspan", "colSpan");
  pull("rowspan", "rowSpan");
  if (/\bdisabled\b/i.test(snippet)) out.disabled = "true";
  if (/\brequired\b/i.test(snippet)) out.required = "true";
  if (/\bchecked\b/i.test(snippet)) out.checked = "true";
  if (/\bcontrols\b/i.test(snippet)) out.controls = "true";
  if (/\bautoplay\b/i.test(snippet)) out.autoplay = "true";
  if (/\bloop\b/i.test(snippet)) out.loop = "true";
  if (/\bmuted\b/i.test(snippet)) out.muted = "true";
  if (/\bmultiple\b/i.test(snippet)) out.multiple = "true";
  if (/\bopen\b/i.test(snippet)) out.openAttr = "true";
  return out;
}
