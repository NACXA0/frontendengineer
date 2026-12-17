/**
 * Flat OutlineRow ↔ nested tree, plus subtree move (node + all descendants).
 */
import { adjustMoveIndex } from "react-arborist";
import type { OutlineRow } from "../seams/desktop/productTypes.js";

export type OutlineTreeNode = {
  id: string;
  name: string;
  tag: string;
  kind: OutlineRow["kind"];
  mainId?: string;
  children?: OutlineTreeNode[];
};

/** Flat depth list → nested tree. */
export function outlineRowsToTree(rows: OutlineRow[]): OutlineTreeNode[] {
  const root: OutlineTreeNode[] = [];
  const stack: { depth: number; node: OutlineTreeNode }[] = [];
  for (const row of rows) {
    const node: OutlineTreeNode = {
      id: row.id,
      name: row.label,
      tag: row.tag,
      kind: row.kind,
      mainId: row.mainId,
    };
    while (stack.length && stack[stack.length - 1]!.depth >= row.depth) stack.pop();
    if (stack.length === 0) root.push(node);
    else {
      const parent = stack[stack.length - 1]!.node;
      if (!parent.children) parent.children = [];
      parent.children.push(node);
    }
    stack.push({ depth: row.depth, node });
  }
  return root;
}

export function outlineTreeToRows(nodes: OutlineTreeNode[], depth = 0): OutlineRow[] {
  const out: OutlineRow[] = [];
  for (const n of nodes) {
    out.push({
      id: n.id,
      tag: n.tag,
      label: n.name,
      depth,
      kind: n.kind,
      mainId: n.mainId,
    });
    if (n.children?.length) out.push(...outlineTreeToRows(n.children, depth + 1));
  }
  return out;
}

function findAndRemove(
  nodes: OutlineTreeNode[],
  id: string,
): { removed: OutlineTreeNode | null; next: OutlineTreeNode[] } {
  const next: OutlineTreeNode[] = [];
  let removed: OutlineTreeNode | null = null;
  for (const n of nodes) {
    if (n.id === id) {
      removed = n;
      continue;
    }
    if (n.children?.length) {
      const r = findAndRemove(n.children, id);
      if (r.removed) removed = r.removed;
      next.push({ ...n, children: r.next.length ? r.next : undefined });
    } else {
      next.push(n);
    }
  }
  return { removed, next };
}

function insertAt(
  nodes: OutlineTreeNode[],
  parentId: string | null,
  index: number,
  node: OutlineTreeNode,
): OutlineTreeNode[] {
  if (parentId == null) {
    const copy = [...nodes];
    copy.splice(Math.max(0, Math.min(index, copy.length)), 0, node);
    return copy;
  }
  return nodes.map((n) => {
    if (n.id === parentId) {
      const children = [...(n.children ?? [])];
      children.splice(Math.max(0, Math.min(index, children.length)), 0, node);
      return { ...n, children };
    }
    if (n.children?.length) {
      return { ...n, children: insertAt(n.children, parentId, index, node) };
    }
    return n;
  });
}

function findNode(nodes: OutlineTreeNode[], id: string): OutlineTreeNode | null {
  for (const n of nodes) {
    if (n.id === id) return n;
    if (n.children?.length) {
      const hit = findNode(n.children, id);
      if (hit) return hit;
    }
  }
  return null;
}

/** True if `maybeAncestorId` is the node or an ancestor of `nodeId`. */
export function isOutlineAncestor(
  rows: OutlineRow[],
  maybeAncestorId: string,
  nodeId: string,
): boolean {
  if (maybeAncestorId === nodeId) return true;
  const tree = outlineRowsToTree(rows);
  const anc = findNode(tree, maybeAncestorId);
  if (!anc) return false;
  return !!findNode(anc.children ?? [], nodeId);
}

/**
 * Move a node (and its entire descendant subtree) under `parentId` at `index`.
 * `index` is the pre-removal slot from react-arborist `onMove`.
 */
export function moveOutlineSubtree(
  rows: OutlineRow[],
  dragId: string,
  parentId: string | null,
  index: number,
): OutlineRow[] | null {
  if (parentId === dragId) return null;
  if (parentId && isOutlineAncestor(rows, dragId, parentId)) return null;

  const tree = outlineRowsToTree(rows);
  const siblingIds =
    parentId == null
      ? tree.map((n) => n.id)
      : (findNode(tree, parentId)?.children ?? []).map((n) => n.id);

  const to = adjustMoveIndex({ index, dragIds: [dragId], siblingIds });
  const { removed, next } = findAndRemove(tree, dragId);
  if (!removed) return null;
  return outlineTreeToRows(insertAt(next, parentId, to, removed));
}

/** Walk iframe DOM into flat outline rows (data-fe-id elements only). */
export function collectOutlineFromDocument(
  doc: Document,
  kindLookup?: Map<string, Pick<OutlineRow, "kind" | "mainId" | "label">>,
): OutlineRow[] {
  const rows: OutlineRow[] = [];
  const root =
    (doc.querySelector(".page[data-fe-id]") as HTMLElement | null) ||
    (doc.querySelector("[data-fe-id]") as HTMLElement | null);
  if (!root) return rows;

  const walk = (el: Element, depth: number) => {
    const id = el.getAttribute("data-fe-id");
    if (!id) return;
    const tag = el.tagName.toLowerCase();
    const known = kindLookup?.get(id);
    const text = (el.childNodes.length === 1 && el.childNodes[0]?.nodeType === 3
      ? (el.textContent ?? "").trim()
      : ""
    ).slice(0, 40);
    rows.push({
      id,
      tag,
      label: known?.label || text || tag,
      depth,
      kind: known?.kind ?? (tag === "button" ? "instance" : "node"),
      mainId: known?.mainId,
    });
    for (const child of Array.from(el.children)) {
      if (child.getAttribute("data-fe-id")) walk(child, depth + 1);
      else {
        // Descend through unmarked wrappers so nested fe-ids stay in the tree.
        const stack = Array.from(child.children);
        while (stack.length) {
          const c = stack.shift()!;
          if (c.getAttribute("data-fe-id")) walk(c, depth + 1);
          else stack.push(...Array.from(c.children));
        }
      }
    }
  };
  walk(root, 0);
  return rows;
}
