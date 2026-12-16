/** Design tokens shared across left-rail panels (variables, selectors, assets, components). */

import type { BoxNode } from "./boxEdit.js";
import { defaultTagForLabel, type HtmlTag } from "./htmlCatalog.js";

export interface DesignVariable {
  id: string;
  name: string;
  kind: "color" | "length";
  value: string;
}

export interface StyleSelector {
  id: string;
  name: string;
  color?: string;
  fontSize?: number;
}

export interface AssetItem {
  id: string;
  kind: "image" | "video" | "file";
  src: string;
  /** Linked canvas node when collected from tree; empty for library uploads. */
  nodeId?: string;
  label: string;
  /** File size in bytes when known. */
  bytes?: number;
  /** MIME type when known. */
  mime?: string;
  /** true when uploaded into the Assets panel (not only referenced on canvas). */
  uploaded?: boolean;
}

export function defaultDemoAssets(): AssetItem[] {
  return [
    {
      id: "demo-hero",
      kind: "image",
      src: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=400&q=60",
      label: "hero-gradient.jpg",
      bytes: 48000,
      mime: "image/jpeg",
      uploaded: true,
    },
    {
      id: "demo-avatar",
      kind: "image",
      src: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200&q=60",
      label: "avatar.jpg",
      bytes: 22000,
      mime: "image/jpeg",
      uploaded: true,
    },
  ];
}

export function mergeAssets(library: AssetItem[], fromTree: AssetItem[]): AssetItem[] {
  const map = new Map<string, AssetItem>();
  for (const a of library) map.set(a.id, a);
  for (const a of fromTree) {
    if (![...map.values()].some((x) => x.src === a.src)) map.set(a.id, a);
  }
  return [...map.values()];
}

export interface NamedComponent {
  id: string;
  name: string;
  nodeId: string;
  tag: HtmlTag;
}

export function defaultVariables(): DesignVariable[] {
  return [
    { id: "v-brand", name: "brand", kind: "color", value: "#146ef5" },
    { id: "v-space", name: "space-md", kind: "length", value: "16" },
  ];
}

export function defaultSelectors(): StyleSelector[] {
  return [
    { id: "s-btn", name: "btn-primary", color: "#146ef5", fontSize: 14 },
    { id: "s-muted", name: "text-muted", color: "#64748b", fontSize: 12 },
  ];
}

export function collectAssets(root: BoxNode | null): AssetItem[] {
  if (!root) return [];
  const out: AssetItem[] = [];
  const walk = (n: BoxNode) => {
    const tag = n.tag ?? defaultTagForLabel(n.label);
    if ((tag === "img" || tag === "video") && n.src) {
      out.push({
        id: `asset-${n.id}`,
        kind: tag === "img" ? "image" : "video",
        src: n.src,
        nodeId: n.id,
        label: n.label || n.id,
      });
    }
    for (const c of n.children ?? []) walk(c);
  };
  walk(root);
  return out;
}

export function collectNamedComponents(root: BoxNode | null): NamedComponent[] {
  if (!root) return [];
  const out: NamedComponent[] = [];
  const walk = (n: BoxNode) => {
    if (n.bindingName || (n.label && n.label !== n.id)) {
      const tag = (n.tag ?? defaultTagForLabel(n.label)) as HtmlTag;
      out.push({
        id: `comp-${n.id}`,
        name: n.bindingName || n.label || n.id,
        nodeId: n.id,
        tag,
      });
    }
    for (const c of n.children ?? []) walk(c);
  };
  walk(root);
  return out;
}

/** Apply selector styles to every node that has the class in className. */
export function applySelectorToTree(
  root: BoxNode,
  selectorName: string,
  patch: { color?: string; fontSize?: number },
): BoxNode {
  const has = (n: BoxNode) =>
    (n.className || "")
      .split(/\s+/)
      .filter(Boolean)
      .includes(selectorName);
  const map = (n: BoxNode): BoxNode => {
    let next = n;
    if (has(n)) {
      next = {
        ...n,
        color: patch.color !== undefined ? patch.color : n.color,
        fontSize: patch.fontSize !== undefined ? patch.fontSize : n.fontSize,
      };
    }
    return {
      ...next,
      children: (next.children ?? []).map(map),
    };
  };
  return map(root);
}

export function setNodeSrc(root: BoxNode, nodeId: string, src: string): BoxNode {
  if (root.id === nodeId) return { ...root, src };
  return {
    ...root,
    children: (root.children ?? []).map((c) => setNodeSrc(c, nodeId, src)),
  };
}

export function renameComponent(
  root: BoxNode,
  nodeId: string,
  name: string,
): BoxNode {
  if (root.id === nodeId) return { ...root, bindingName: name, label: name };
  return {
    ...root,
    children: (root.children ?? []).map((c) => renameComponent(c, nodeId, name)),
  };
}

/** Resolve var(--name) or {name} against design variables. */
export function resolveVarRef(
  raw: string,
  variables: DesignVariable[],
): string {
  const m = raw.match(/^var\(--([a-zA-Z0-9_-]+)\)$/) || raw.match(/^\{([a-zA-Z0-9_-]+)\}$/);
  if (!m) return raw;
  const hit = variables.find((v) => v.name === m[1]);
  return hit ? hit.value : raw;
}
