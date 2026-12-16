/** Multi-page session helpers (Webflow Pages) — keep plugin.ts under 300 lines. */
import { demoPageTree, type BoxNode } from "./boxEdit.js";
import type { ShellModel } from "./shell.js";

export function stashCurrentPage(model: ShellModel, boxRoot: BoxNode): ShellModel {
  return {
    ...model,
    boxes: boxRoot,
    pageTrees: { ...model.pageTrees, [model.pageId]: boxRoot },
  };
}

export function selectPage(
  model: ShellModel,
  boxRoot: BoxNode,
  pageId: string,
): { model: ShellModel; boxRoot: BoxNode } {
  const next = stashCurrentPage(model, boxRoot);
  const pageMeta = next.pages.find((p) => p.id === pageId);
  const pageName = pageMeta?.name || pageMeta?.nameKey || pageId;
  const tree = next.pageTrees[pageId] || demoPageTree(pageId, String(pageName));
  return {
    boxRoot: tree,
    model: {
      ...next,
      pageId,
      boxes: tree,
      pageTrees: { ...next.pageTrees, [pageId]: tree },
      selectedId: null,
      viewMode: "edit",
      leftPanel: "pages",
    },
  };
}

export function addPage(
  model: ShellModel,
  boxRoot: BoxNode,
): { model: ShellModel; boxRoot: BoxNode; name: string } {
  const n = model.pages.length + 1;
  const id = `page-${n}`;
  const name = model.locale === "en" ? `Page ${n}` : `页面 ${n}`;
  const tree = demoPageTree(id, name);
  const stashed = stashCurrentPage(model, boxRoot);
  return {
    boxRoot: tree,
    name,
    model: {
      ...stashed,
      pages: [...stashed.pages, { id, name, path: `/page-${n}` }],
      pageId: id,
      boxes: tree,
      pageTrees: { ...stashed.pageTrees, [id]: tree },
      selectedId: null,
      leftPanel: "pages",
      viewMode: "edit",
    },
  };
}
