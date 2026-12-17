/**
 * Default UI + icon libraries for the Components panel (PRD: Radix UI + Lucide).
 * Custom / npm packages can be registered later via adapters / aliases — not auto-generators.
 */

export type ComponentLibraryId = "radix" | "native" | "custom";
export type IconLibraryId = "lucide" | "remix";

export interface CatalogComponent {
  id: string;
  library: ComponentLibraryId;
  name: string;
  /** Inserted into the page as HTML (preview); production emit uses adapters. */
  html: string;
  width: number;
  height: number;
  tags: string[];
}

export interface CatalogIcon {
  id: string;
  library: IconLibraryId;
  name: string;
  /** Inline SVG for preview insert */
  svg: string;
}

/** Default project libraries — matches PRD wizard defaults. */
export const DEFAULT_UI_LIBRARY: ComponentLibraryId = "radix";
export const DEFAULT_ICON_LIBRARY: IconLibraryId = "lucide";

export const RADIX_COMPONENTS: CatalogComponent[] = [
  {
    id: "radix-button",
    library: "radix",
    name: "Button",
    tags: ["radix", "button", "cta"],
    width: 120,
    height: 40,
    html: `<button data-fe-id="" data-fe-comp="radix-button" class="fe-c-btn" type="button">Button</button>`,
  },
  {
    id: "radix-badge",
    library: "radix",
    name: "Badge",
    tags: ["radix", "badge"],
    width: 72,
    height: 24,
    html: `<span data-fe-id="" data-fe-comp="radix-badge" class="fe-c-badge">Badge</span>`,
  },
  {
    id: "radix-input",
    library: "radix",
    name: "Input",
    tags: ["radix", "input", "form"],
    width: 200,
    height: 36,
    html: `<input data-fe-id="" data-fe-comp="radix-input" class="fe-c-input" placeholder="Input" />`,
  },
  {
    id: "radix-card",
    library: "radix",
    name: "Card",
    tags: ["radix", "card", "layout"],
    width: 240,
    height: 120,
    html: `<div data-fe-id="" data-fe-comp="radix-card" class="fe-c-card"><strong data-fe-id="">Card</strong><p data-fe-id="">Description</p></div>`,
  },
  {
    id: "radix-switch",
    library: "radix",
    name: "Switch",
    tags: ["radix", "switch"],
    width: 44,
    height: 24,
    html: `<button data-fe-id="" data-fe-comp="radix-switch" class="fe-c-switch" type="button" role="switch" aria-checked="false"></button>`,
  },
  {
    id: "radix-tabs",
    library: "radix",
    name: "Tabs",
    tags: ["radix", "tabs"],
    width: 260,
    height: 40,
    html: `<div data-fe-id="" data-fe-comp="radix-tabs" class="fe-c-tabs" role="tablist"><button data-fe-id="" type="button" role="tab" aria-selected="true">Tab A</button><button data-fe-id="" type="button" role="tab">Tab B</button></div>`,
  },
];

export const NATIVE_COMPONENTS: CatalogComponent[] = [
  {
    id: "native-heading",
    library: "native",
    name: "Heading",
    tags: ["text", "heading"],
    width: 200,
    height: 32,
    html: `<h2 data-fe-id="" data-fe-comp="native-heading" class="fe-c-h2">Heading</h2>`,
  },
  {
    id: "native-text",
    library: "native",
    name: "Text",
    tags: ["text"],
    width: 220,
    height: 48,
    html: `<p data-fe-id="" data-fe-comp="native-text" class="fe-c-p">Body text</p>`,
  },
  {
    id: "native-image",
    library: "native",
    name: "Image",
    tags: ["media", "image"],
    width: 160,
    height: 100,
    html: `<div data-fe-id="" data-fe-comp="native-image" class="fe-c-img" role="img" aria-label="Image"></div>`,
  },
];

const ICON = (path: string) =>
  `<svg data-fe-id="" data-fe-comp="lucide-icon" class="fe-c-icon" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${path}</svg>`;

export const LUCIDE_ICONS: CatalogIcon[] = [
  { id: "lucide-heart", library: "lucide", name: "Heart", svg: ICON('<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>') },
  { id: "lucide-star", library: "lucide", name: "Star", svg: ICON('<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>') },
  { id: "lucide-search", library: "lucide", name: "Search", svg: ICON('<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>') },
  { id: "lucide-user", library: "lucide", name: "User", svg: ICON('<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>') },
  { id: "lucide-settings", library: "lucide", name: "Settings", svg: ICON('<path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/>') },
];

export function allComponents(): CatalogComponent[] {
  return [...RADIX_COMPONENTS, ...NATIVE_COMPONENTS];
}

export function mintComponentHtml(comp: CatalogComponent): string {
  const id = `el-${Math.random().toString(36).slice(2, 9)}`;
  return comp.html.replace(/data-fe-id=""/g, `data-fe-id="${id}"`);
}

export function mintIconHtml(icon: CatalogIcon): string {
  const id = `el-${Math.random().toString(36).slice(2, 9)}`;
  return icon.svg.replace(/data-fe-id=""/g, `data-fe-id="${id}"`);
}
