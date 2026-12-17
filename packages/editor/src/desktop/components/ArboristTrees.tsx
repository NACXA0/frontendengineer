/**
 * Collapsible outline + file explorer via react-arborist (VS Code / Finder-style).
 * Outline supports drag-and-drop reparenting (moves node + all descendants).
 */
import { useCallback, useMemo } from "react";
import { Tree, type NodeRendererProps } from "react-arborist";
import { ChevronDown, ChevronRight, FileCode2, Folder, FolderOpen, Layers } from "lucide-react";
import type { OutlineRow } from "../../seams/desktop/productTypes.js";
import { FILE_TREE, type ProjectFile } from "../../app/sampleProject.js";
import {
  moveOutlineSubtree,
  outlineRowsToTree,
  type OutlineTreeNode,
} from "../outlineTree.js";

export type { OutlineTreeNode };
export { outlineRowsToTree } from "../outlineTree.js";

export type FileTreeNode = {
  id: string;
  name: string;
  kind: "file" | "folder";
  children?: FileTreeNode[];
};

export function projectFilesToTree(nodes: ProjectFile[] = FILE_TREE): FileTreeNode[] {
  return nodes.map((n) => {
    const name = n.path.includes("/") ? n.path.slice(n.path.lastIndexOf("/") + 1) : n.path;
    if (n.kind === "folder") {
      return {
        id: n.path,
        name,
        kind: "folder" as const,
        children: projectFilesToTree(n.children ?? []),
      };
    }
    return { id: n.path, name, kind: "file" as const };
  });
}

function OutlineNode({ node, style, dragHandle }: NodeRendererProps<OutlineTreeNode>) {
  const Icon = node.isInternal ? (node.isOpen ? FolderOpen : Folder) : Layers;
  return (
    <div
      ref={dragHandle}
      style={style}
      className={`ds-tree-row ${node.isSelected ? "is-selected" : ""}`}
      data-testid={`ds-outline-${node.id}`}
      onClick={(e) => node.handleClick(e)}
    >
      <button
        type="button"
        className="ds-tree-caret"
        aria-label={node.isOpen ? "collapse" : "expand"}
        disabled={node.isLeaf}
        onClick={(e) => {
          e.stopPropagation();
          node.toggle();
        }}
      >
        {node.isLeaf ? (
          <span className="ds-tree-caret-spacer" />
        ) : node.isOpen ? (
          <ChevronDown size={12} />
        ) : (
          <ChevronRight size={12} />
        )}
      </button>
      <Icon size={13} className="ds-tree-icon" aria-hidden />
      <span className="ds-tree-name">{node.data.name}</span>
      <span className="ds-tree-meta">{node.data.tag}</span>
    </div>
  );
}

function FileNode({ node, style, dragHandle }: NodeRendererProps<FileTreeNode>) {
  const Icon =
    node.data.kind === "folder" ? (node.isOpen ? FolderOpen : Folder) : FileCode2;
  return (
    <div
      ref={dragHandle}
      style={style}
      className={`ds-tree-row ${node.isSelected ? "is-selected" : ""}`}
      data-testid={`ds-file-${node.id}`}
      onClick={(e) => node.handleClick(e)}
    >
      <button
        type="button"
        className="ds-tree-caret"
        aria-label={node.isOpen ? "collapse" : "expand"}
        disabled={node.isLeaf}
        onClick={(e) => {
          e.stopPropagation();
          node.toggle();
        }}
      >
        {node.isLeaf ? (
          <span className="ds-tree-caret-spacer" />
        ) : node.isOpen ? (
          <ChevronDown size={12} />
        ) : (
          <ChevronRight size={12} />
        )}
      </button>
      <Icon size={13} className="ds-tree-icon" aria-hidden />
      <span className="ds-tree-name">{node.data.name}</span>
    </div>
  );
}

export function OutlineArborist({
  rows,
  selectedId,
  onSelect,
  onReorder,
  height = 220,
  width = "100%",
}: {
  rows: OutlineRow[];
  selectedId?: string | null;
  onSelect: (row: OutlineRow) => void;
  /** Called after a successful drag-reparent (subtree moved). */
  onReorder?: (next: OutlineRow[], move: { domId: string; parentId: string | null; index: number }) => void;
  height?: number;
  width?: number | string;
}) {
  const data = useMemo(() => outlineRowsToTree(rows), [rows]);
  const selection = selectedId ? selectedId : undefined;

  const onMove = useCallback(
    (args: {
      dragIds: string[];
      parentId: string | null;
      index: number;
    }) => {
      const dragId = args.dragIds[0];
      if (!dragId) return;
      // Root page stays put — only reparent its descendants.
      if (rows[0]?.id === dragId && rows[0]?.depth === 0) return;
      const next = moveOutlineSubtree(rows, dragId, args.parentId, args.index);
      if (!next) return;
      // Compute post-move sibling index for the guest DOM.
      const tree = outlineRowsToTree(next);
      let index = args.index;
      if (args.parentId == null) {
        index = tree.findIndex((n) => n.id === dragId);
      } else {
        const walk = (nodes: OutlineTreeNode[]): number => {
          for (const n of nodes) {
            if (n.id === args.parentId) {
              return (n.children ?? []).findIndex((c) => c.id === dragId);
            }
            const hit = walk(n.children ?? []);
            if (hit >= 0) return hit;
          }
          return -1;
        };
        index = walk(tree);
      }
      onReorder?.(next, {
        domId: dragId,
        parentId: args.parentId,
        index: Math.max(0, index),
      });
    },
    [rows, onReorder],
  );

  return (
    <div className="ds-arborist" data-testid="ds-outline-tree">
      <Tree
        data={data}
        openByDefault
        width={width}
        height={height}
        indent={14}
        rowHeight={28}
        disableDrag={(data) => data.id === rows[0]?.id}
        disableDrop={({ parentNode, dragNodes }) => {
          // Block dropping into self or any descendant (would orphan the subtree).
          return dragNodes.some((d) => {
            let p: typeof parentNode | null = parentNode;
            while (p) {
              if (p.id === d.id) return true;
              p = p.parent;
            }
            return false;
          });
        }}
        selection={selection}
        onMove={onMove}
        onActivate={(node) => {
          const d = node.data;
          onSelect({
            id: d.id,
            tag: d.tag,
            label: d.name,
            depth: node.level,
            kind: d.kind,
            mainId: d.mainId,
          });
        }}
      >
        {OutlineNode}
      </Tree>
    </div>
  );
}

export function FileArborist({
  query,
  activePath,
  onOpen,
  height = 280,
  width = "100%",
}: {
  query: string;
  activePath: string | null;
  onOpen: (path: string) => void;
  height?: number;
  width?: number | string;
}) {
  const data = useMemo(() => projectFilesToTree(FILE_TREE), []);
  const searchTerm = query.trim();
  return (
    <div className="ds-arborist" data-testid="ds-file-tree">
      <Tree
        data={data}
        openByDefault
        width={width}
        height={height}
        indent={14}
        rowHeight={28}
        disableDrag
        disableDrop
        searchTerm={searchTerm || undefined}
        selection={activePath ?? undefined}
        onActivate={(node) => {
          if (node.data.kind === "file") onOpen(node.data.id);
          else node.toggle();
        }}
      >
        {FileNode}
      </Tree>
    </div>
  );
}
