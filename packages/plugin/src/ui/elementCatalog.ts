/**
 * Add Elements catalog — Webflow / Webstudio style grouped primitives.
 * Labels are i18n keys (resolved at render via ui/i18n).
 */
import type { I18nKey } from "./i18n.js";
import type { HtmlTag } from "./htmlCatalog.js";

export interface AddElementDef {
  id: string;
  tag: HtmlTag;
  /** i18n key for display label */
  labelKey: I18nKey;
  /** Lucide icon name */
  icon: string;
  blurbKey?: I18nKey;
  defaults?: {
    width?: number;
    height?: number;
    textContent?: string;
    display?: string;
    direction?: string;
  };
}

export interface AddElementGroup {
  id: string;
  titleKey: I18nKey;
  items: AddElementDef[];
}

export const ADD_ELEMENT_GROUPS: AddElementGroup[] = [
  {
    id: "structure",
    titleKey: "add.group.structure",
    items: [
      { id: "div", tag: "div", labelKey: "el.div", icon: "Square", defaults: { display: "flex", direction: "column", width: 200, height: 80 } },
      { id: "section", tag: "section", labelKey: "el.section", icon: "Rows3", defaults: { display: "flex", direction: "column", width: 358, height: 120 } },
      { id: "container", tag: "div", labelKey: "el.container", icon: "Box", defaults: { display: "flex", direction: "column", width: 320, height: 100 } },
      { id: "main", tag: "main", labelKey: "el.main", icon: "AppWindow", defaults: { display: "flex", direction: "column", width: 358, height: 200 } },
      { id: "header", tag: "header", labelKey: "el.header", icon: "PanelTop", defaults: { display: "flex", direction: "row", width: 358, height: 56 } },
      { id: "footer", tag: "footer", labelKey: "el.footer", icon: "PanelBottom", defaults: { display: "flex", direction: "row", width: 358, height: 56 } },
      { id: "nav", tag: "nav", labelKey: "el.nav", icon: "Menu", defaults: { display: "flex", direction: "row", width: 358, height: 48 } },
      { id: "aside", tag: "aside", labelKey: "el.aside", icon: "PanelLeft", defaults: { display: "flex", direction: "column", width: 120, height: 200 } },
    ],
  },
  {
    id: "typography",
    titleKey: "add.group.typography",
    items: [
      { id: "h1", tag: "h1", labelKey: "el.h1", icon: "Heading1", defaults: { textContent: "Heading 1", height: 40, width: 240 } },
      { id: "h2", tag: "h2", labelKey: "el.h2", icon: "Heading2", defaults: { textContent: "Heading 2", height: 36, width: 220 } },
      { id: "h3", tag: "h3", labelKey: "el.h3", icon: "Heading3", defaults: { textContent: "Heading 3", height: 32, width: 200 } },
      { id: "p", tag: "p", labelKey: "el.p", icon: "Type", defaults: { textContent: "Paragraph", height: 48, width: 240 } },
      { id: "span", tag: "span", labelKey: "el.span", icon: "WholeWord", defaults: { textContent: "Text", height: 24, width: 80 } },
      { id: "blockquote", tag: "blockquote", labelKey: "el.blockquote", icon: "Quote", defaults: { textContent: "Quote", height: 48, width: 240 } },
      { id: "code", tag: "code", labelKey: "el.code", icon: "Code", defaults: { textContent: "code", height: 24, width: 80 } },
    ],
  },
  {
    id: "basic",
    titleKey: "add.group.basic",
    items: [
      { id: "a", tag: "a", labelKey: "el.a", icon: "Link", defaults: { textContent: "Link", height: 24, width: 80 } },
      { id: "button", tag: "button", labelKey: "el.button", icon: "RectangleHorizontal", defaults: { textContent: "Button", height: 40, width: 120 } },
      { id: "img", tag: "img", labelKey: "el.img", icon: "Image", defaults: { width: 160, height: 120 } },
      { id: "video", tag: "video", labelKey: "el.video", icon: "Video", defaults: { width: 240, height: 135 } },
      { id: "ul", tag: "ul", labelKey: "el.ul", icon: "List", defaults: { display: "flex", direction: "column", width: 200, height: 80 } },
      { id: "li", tag: "li", labelKey: "el.li", icon: "ListOrdered", defaults: { textContent: "Item", height: 28, width: 160 } },
    ],
  },
  {
    id: "forms",
    titleKey: "add.group.forms",
    items: [
      { id: "form", tag: "form", labelKey: "el.form", icon: "ClipboardList", defaults: { display: "flex", direction: "column", width: 280, height: 160 } },
      { id: "label", tag: "label", labelKey: "el.label", icon: "Tag", defaults: { textContent: "Label", height: 24, width: 100 } },
      { id: "input", tag: "input", labelKey: "el.input", icon: "TextCursorInput", defaults: { width: 200, height: 36 } },
      { id: "textarea", tag: "textarea", labelKey: "el.textarea", icon: "TextSelect", defaults: { width: 200, height: 80 } },
      { id: "select", tag: "select", labelKey: "el.select", icon: "ChevronDown", defaults: { width: 200, height: 36 } },
    ],
  },
];

export function findAddElement(id: string): AddElementDef | undefined {
  for (const g of ADD_ELEMENT_GROUPS) {
    const hit = g.items.find((i) => i.id === id);
    if (hit) return hit;
  }
  return undefined;
}

/** Demo pages list — Webflow Pages panel shape. */
export interface PageItem {
  id: string;
  /** Resolved display name (custom pages). */
  name?: string;
  /** Built-in pages use i18n keys. */
  nameKey?: I18nKey;
  path: string;
  isHome?: boolean;
}

export const DEMO_PAGES: PageItem[] = [
  { id: "home", nameKey: "page.home", path: "/", isHome: true },
  { id: "about", nameKey: "page.about", path: "/about" },
  { id: "contact", nameKey: "page.contact", path: "/contact" },
];
