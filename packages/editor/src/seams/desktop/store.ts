import { create } from "zustand";
import {
  FILE_TREE,
  SAMPLE_FILE,
  SAMPLE_PAGES,
  SAMPLE_TSX,
  flattenFiles,
  type ProjectFile,
} from "../../app/sampleProject.js";
import {
  addSelection,
  removeSelection,
  type ElementEvidence,
  type ElementSelection,
} from "./evidence.js";
import {
  buildHandoffPrompt,
  DEFAULT_AGENT_APP,
  getAgentApp,
  type AgentAppId,
  type AgentHandoffPacket,
} from "./agentApps.js";
import type {
  AdapterChip,
  AssetItem,
  ChangesetEntry,
  ClassSelector,
  CodeHighlightRange,
  ConnectionState,
  DesignVariable,
  OutlineRow,
  RegisteredComponent,
  RenderRoot,
  SelectionZoneState,
  TemplatePickerState,
  UndoSyncEntry,
} from "./productTypes.js";
import type { FreshnessState } from "../../freshness.js";
import type { AnnotationMismatch } from "./annotationDiff.js";

export type CanvasTool = "select" | "pan" | "frame" | "text" | "image" | "artifact";
export type EditorMode = "design" | "preview";
export type LeftPanelView =
  | "designs"
  | "pages"
  | "components"
  | "artifacts"
  | "code"
  | "help"
  | null;

export type {
  ChangesetEntry,
  ConnectionState,
  OutlineRow,
  RegisteredComponent,
  RenderRoot,
  SelectionZoneState,
};

export type NodeKind = "frame" | "text" | "image" | "artifact";

export interface CanvasNode {
  id: string;
  kind: NodeKind;
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
  text?: string;
  src?: string;
}

export interface DomHit {
  domId: string;
  tagName: string;
  rect: { top: number; left: number; width: number; height: number };
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant" | "system";
  text: string;
  /** Onlook-style element context attached to this turn. */
  elements?: ElementEvidence[];
  frames?: { id: string; name: string }[];
  at: number;
}

interface DesktopState {
  mode: EditorMode;
  tool: CanvasTool;
  leftPanel: LeftPanelView;
  leftLocked: boolean;
  /** Left sidebar width (px); drag-resizable. */
  leftPanelWidth: number;
  /** Code panel file-tree width (px); drag-resizable. */
  codeTreeWidth: number;
  chatOpen: boolean;
  /** Project chat width (px); drag-resizable. */
  chatWidth: number;
  /** Webflow-era inspector (left of chat); foldable + drag-resizable. */
  inspectorOpen: boolean;
  inspectorWidth: number;
  scale: number;
  pan: { x: number; y: number };
  nodes: CanvasNode[];
  selectedNodeId: string | null;
  selectedDom: DomHit | null;
  /** Onlook canvas → chat context (ElementChips). */
  elementSelections: ElementSelection[];
  inlineDraft: string;
  inlineOpen: boolean;
  /** Onlook: orb collapsed until user expands chat; never autofocus on pick. */
  inlineExpanded: boolean;
  chatMessages: ChatMessage[];
  /** Preferred outside agent for MCP handoff (not an LLM API). */
  preferredAgent: AgentAppId;
  pages: { id: string; name: string; path: string }[];
  currentPageId: string;
  codeTabs: string[];
  activeCodePath: string | null;
  codeBuffers: Record<string, { content: string; dirty: boolean }>;
  historyPast: string[];
  historyFuture: string[];
  drawing: { kind: CanvasTool; x0: number; y0: number; x1: number; y1: number } | null;

  /** Product shell — viewport, connection, freshness, sync. */
  viewport: number;
  connection: ConnectionState;
  freshness: FreshnessState;
  lastPullAt: number | null;
  followViewport: boolean;
  pluginDataProbeOk: boolean;
  qualityReportOpen: boolean;
  changesetOpen: boolean;
  changeset: ChangesetEntry[];
  pendingWrites: UndoSyncEntry[];
  undoSyncStack: UndoSyncEntry[];
  renderRoot: RenderRoot;
  frameOutline: OutlineRow[];
  registeredComponents: RegisteredComponent[];
  codeHighlightRange: CodeHighlightRange | null;
  selectionZones: SelectionZoneState | null;
  confirmQueue: { id: string; summary: string; payload: unknown }[];
  associatedIds: string[];
  templatePicker: TemplatePickerState | null;
  backupMismatches: AnnotationMismatch[];
  designVariables: DesignVariable[];
  classSelectors: ClassSelector[];
  assets: AssetItem[];
  adapters: AdapterChip[];
  assetsView: "grid" | "list";

  setMode: (m: EditorMode) => void;
  setTool: (t: CanvasTool) => void;
  setLeftPanel: (v: LeftPanelView) => void;
  toggleLeftPanel: (v: NonNullable<LeftPanelView>) => void;
  setLeftPanelWidth: (w: number) => void;
  setCodeTreeWidth: (w: number) => void;
  setChatOpen: (open: boolean) => void;
  toggleChat: () => void;
  setChatWidth: (w: number) => void;
  setInspectorOpen: (open: boolean) => void;
  toggleInspector: () => void;
  setInspectorWidth: (w: number) => void;
  setScale: (s: number) => void;
  zoomBy: (delta: number) => void;
  setPan: (p: { x: number; y: number }) => void;
  selectNode: (id: string | null) => void;
  moveNode: (id: string, x: number, y: number, recordHistory?: boolean) => void;
  addNode: (node: CanvasNode) => void;
  removeNode: (id: string) => void;
  setSelectedDom: (hit: DomHit | null) => void;
  addElementSelection: (evidence: ElementEvidence, frameNodeId: string, shiftHeld?: boolean) => void;
  removeElementSelection: (id: string) => void;
  clearElementSelections: () => void;
  setInlineDraft: (v: string) => void;
  setInlineOpen: (open: boolean) => void;
  setInlineExpanded: (open: boolean) => void;
  updateNodeText: (id: string, text: string) => void;
  sendChat: (text: string, fromInline?: boolean) => void;
  setPreferredAgent: (id: AgentAppId) => void;
  setCurrentPage: (id: string) => void;
  openFile: (path: string) => void;
  closeFile: (path: string) => void;
  updateCode: (path: string, content: string) => void;
  saveCode: (path?: string) => void;
  pushHistory: () => void;
  undo: () => void;
  redo: () => void;
  beginDraw: (kind: CanvasTool, x: number, y: number) => void;
  updateDraw: (x: number, y: number) => void;
  endDraw: () => void;
  /** Onlook text tool: click-to-place, then disarm to select. */
  placeTextAt: (x: number, y: number) => void;
  /** Onlook image tool: place a node (caller may have picked a file first). */
  placeImageAt: (x: number, y: number, src?: string) => void;
  resetCamera: () => void;

  setViewport: (v: number, opts?: { height?: number }) => void;
  setConnection: (c: ConnectionState) => void;
  setFreshness: (f: FreshnessState) => void;
  setFollowViewport: (on: boolean) => void;
  setPluginDataProbeOk: (ok: boolean) => void;
  setQualityReportOpen: (open: boolean) => void;
  setChangesetOpen: (open: boolean) => void;
  appendChangeset: (entry: ChangesetEntry) => void;
  clearChangeset: () => void;
  enqueuePendingWrite: (entry: UndoSyncEntry) => void;
  flushPendingWrites: () => UndoSyncEntry[];
  pushUndoSync: (entry: UndoSyncEntry) => void;
  undoSynced: () => UndoSyncEntry | null;
  setRenderRoot: (root: RenderRoot) => void;
  setFrameOutline: (rows: OutlineRow[]) => void;
  setRegisteredComponents: (list: RegisteredComponent[]) => void;
  jumpToCode: (path: string, startLine: number, endLine: number) => void;
  setSelectionZones: (z: SelectionZoneState | null) => void;
  enqueueConfirm: (item: { id: string; summary: string; payload: unknown }) => void;
  resolveConfirm: (id: string, accept: boolean) => void;
  markPulled: () => void;
  setAssociatedIds: (ids: string[]) => void;
  setTemplatePicker: (s: TemplatePickerState | null) => void;
  setBackupMismatches: (m: AnnotationMismatch[]) => void;
  resolveBackupMismatch: (shapeId: string, side: "backup" | "pluginData") => void;
  setAssetsView: (v: "grid" | "list") => void;
  hydratePendingWrites: () => void;
}

function snapshot(nodes: CanvasNode[]) {
  return JSON.stringify(nodes);
}

function uid(prefix: string) {
  return `${prefix}-${Math.random().toString(36).slice(2, 9)}`;
}

const initialFrame: CanvasNode = {
  id: "frame-hero",
  kind: "frame",
  name: "Sample Board",
  x: 80,
  y: 60,
  width: 820,
  height: 480,
};

function seedBuffers(): Record<string, { content: string; dirty: boolean }> {
  const out: Record<string, { content: string; dirty: boolean }> = {};
  for (const f of flattenFiles(FILE_TREE).filter((x) => x.kind === "file")) {
    out[f.path] = { content: f.content ?? "", dirty: false };
  }
  if (!out[SAMPLE_FILE]) out[SAMPLE_FILE] = { content: SAMPLE_TSX, dirty: false };
  return out;
}

export const useDesktopStore = create<DesktopState>((set, get) => ({
  mode: "design",
  tool: "select",
  leftPanel: "designs",
  leftLocked: true,
  leftPanelWidth: 240,
  codeTreeWidth: 180,
  chatOpen: true,
  chatWidth: 300,
  inspectorOpen: true,
  inspectorWidth: 260,
  scale: 0.75,
  pan: { x: 120, y: 80 },
  nodes: [initialFrame],
  selectedNodeId: "frame-hero",
  selectedDom: null,
  elementSelections: [],
  inlineDraft: "",
  inlineOpen: false,
  inlineExpanded: false,
  chatMessages: [],
  preferredAgent: (() => {
    try {
      const saved = localStorage.getItem("fe-preferred-agent");
      if (
        saved === "cursor" ||
        saved === "opencode" ||
        saved === "claude-code" ||
        saved === "codex" ||
        saved === "vscode" ||
        saved === "stub"
      ) {
        return saved;
      }
    } catch {
      /* ignore */
    }
    return DEFAULT_AGENT_APP;
  })(),
  pages: SAMPLE_PAGES.map((p) => ({ ...p })),
  currentPageId: SAMPLE_PAGES[0]?.id ?? "sample-board",
  codeTabs: [SAMPLE_FILE],
  activeCodePath: SAMPLE_FILE,
  codeBuffers: seedBuffers(),
  historyPast: [],
  historyFuture: [],
  drawing: null,

  viewport: 1440,
  connection: "offline-zip",
  freshness: "synced",
  lastPullAt: null,
  followViewport: false,
  pluginDataProbeOk: false,
  qualityReportOpen: false,
  changesetOpen: false,
  changeset: [],
  pendingWrites: [],
  undoSyncStack: [],
  renderRoot: { kind: "page", id: SAMPLE_PAGES[0]?.id ?? "sample-board" },
  frameOutline: [
    { id: "frame-hero", tag: "div", label: "page", depth: 0, kind: "node" },
    { id: "hero-card", tag: "div", label: "Card", depth: 1, kind: "node" },
    { id: "hero-title", tag: "h2", label: "Sample Board", depth: 2, kind: "node" },
    { id: "hero-copy", tag: "p", label: "Click to select…", depth: 2, kind: "node" },
    { id: "btn-main", tag: "button", label: "Button", depth: 1, kind: "instance", mainId: "Button" },
    { id: "badge-1", tag: "div", label: "Badge", depth: 1, kind: "instance", mainId: "Badge" },
    { id: "plain-div", tag: "div", label: "div", depth: 1, kind: "node" },
  ],
  registeredComponents: [
    { id: "Button", name: "Button", codePath: "src/components/ui/button#Button" },
    { id: "Badge", name: "Badge", codePath: "src/components/ui/badge#Badge", needsAnnotate: true },
  ],
  codeHighlightRange: null,
  selectionZones: null,
  confirmQueue: [],
  associatedIds: ["btn-main"],
  templatePicker: null,
  backupMismatches: [],
  designVariables: [
    { id: "color-fg", name: "--fg", value: "#18181b", kind: "color" },
    { id: "color-bg", name: "--bg", value: "#ffffff", kind: "color" },
    { id: "radius-lg", name: "--radius-lg", value: "0.5rem", kind: "radius" },
    { id: "space-4", name: "--space-4", value: "1rem", kind: "space" },
  ],
  classSelectors: [
    { id: "btn", name: ".btn", count: 2 },
    { id: "card", name: ".card", count: 1 },
    { id: "badge", name: ".badge", count: 1 },
  ],
  assets: [
    { id: "a1", name: "hero.png", kind: "image" },
    { id: "a2", name: "logo.svg", kind: "svg" },
  ],
  adapters: [
    { id: "radix", label: "radix", enabled: true },
    { id: "none", label: "none", enabled: true },
  ],
  assetsView: "grid",

  setMode: (m) => set({ mode: m, tool: m === "preview" ? "select" : get().tool }),
  setTool: (t) => set({ tool: t, mode: "design" }),
  setLeftPanel: (v) => set({ leftPanel: v }),
  toggleLeftPanel: (v) => {
    // Onlook rail: active view press is a no-op; panel stays on one of designs|artifacts|code|help.
    const { leftPanel } = get();
    if (leftPanel === v) return;
    set({
      leftPanel: v,
      leftLocked: true,
      ...(v === "code" && get().leftPanelWidth < 420 ? { leftPanelWidth: 480 } : {}),
    });
  },
  setLeftPanelWidth: (w) => set({ leftPanelWidth: Math.min(720, Math.max(180, Math.round(w))) }),
  setCodeTreeWidth: (w) => set({ codeTreeWidth: Math.min(420, Math.max(120, Math.round(w))) }),
  setChatOpen: (open) => set({ chatOpen: open }),
  toggleChat: () => set({ chatOpen: !get().chatOpen }),
  setChatWidth: (w) => set({ chatWidth: Math.min(560, Math.max(240, Math.round(w))) }),
  setInspectorOpen: (open) => set({ inspectorOpen: open }),
  toggleInspector: () => set({ inspectorOpen: !get().inspectorOpen }),
  setInspectorWidth: (w) =>
    set({ inspectorWidth: Math.min(480, Math.max(220, Math.round(w))) }),
  setScale: (s) => set({ scale: Math.min(3, Math.max(0.15, s)) }),
  zoomBy: (delta) => set({ scale: Math.min(3, Math.max(0.15, get().scale + delta)) }),
  setPan: (p) => set({ pan: p }),
  selectNode: (id) => set({ selectedNodeId: id, selectedDom: null }),
  moveNode: (id, x, y, recordHistory = false) => {
    if (recordHistory) get().pushHistory();
    set({
      nodes: get().nodes.map((n) => (n.id === id ? { ...n, x, y } : n)),
    });
  },
  addNode: (node) => {
    get().pushHistory();
    set({ nodes: [...get().nodes, node], selectedNodeId: node.id, tool: "select" });
  },
  removeNode: (id) => {
    get().pushHistory();
    set({
      nodes: get().nodes.filter((n) => n.id !== id),
      selectedNodeId: get().selectedNodeId === id ? null : get().selectedNodeId,
    });
  },
  setSelectedDom: (hit) => set({ selectedDom: hit }),
  addElementSelection: (evidence, frameNodeId, shiftHeld = false) => {
    const { selections, outcome } = addSelection(
      get().elementSelections,
      evidence,
      frameNodeId,
      shiftHeld,
    );
    if (outcome === "already-held") {
      set({
        elementSelections: removeSelection(get().elementSelections, evidence.id),
        inlineOpen: get().elementSelections.length > 1,
      });
      return;
    }
    if (outcome !== "added") return;
    set({
      elementSelections: selections,
      selectedDom: {
        domId: evidence.id,
        tagName: evidence.tag,
        rect: { top: 0, left: 0, width: 0, height: 0 },
      },
      // Onlook: keep right chat as-is; show orb only — do not steal focus into a bubble.
      inlineOpen: true,
      inlineExpanded: false,
      selectedNodeId: frameNodeId,
    });
  },
  removeElementSelection: (id) => {
    const next = removeSelection(get().elementSelections, id);
    set({
      elementSelections: next,
      inlineOpen: next.length > 0,
      selectedDom: next[0]
        ? {
            domId: next[0].evidence.id,
            tagName: next[0].evidence.tag,
            rect: { top: 0, left: 0, width: 0, height: 0 },
          }
        : null,
    });
  },
  clearElementSelections: () =>
    set({
      elementSelections: [],
      inlineOpen: false,
      inlineExpanded: false,
      inlineDraft: "",
      selectedDom: null,
      selectionZones: null,
    }),
  setInlineDraft: (v) => set({ inlineDraft: v }),
  setInlineOpen: (open) => set({ inlineOpen: open, inlineExpanded: open ? get().inlineExpanded : false }),
  setInlineExpanded: (open) => set({ inlineExpanded: open, inlineOpen: open || get().inlineOpen }),
  updateNodeText: (id, text) => {
    get().pushHistory();
    set({
      nodes: get().nodes.map((n) => (n.id === id ? { ...n, text } : n)),
    });
  },
  setPreferredAgent: (id) => {
    try {
      localStorage.setItem("fe-preferred-agent", id);
    } catch {
      /* ignore */
    }
    set({ preferredAgent: id });
  },
  sendChat: (text, fromInline = false) => {
    const trimmed = text.trim();
    const elements = get().elementSelections.map((s) => s.evidence);
    const frameIdSet = new Set(get().elementSelections.map((s) => s.frameNodeId));
    const selected = get().selectedNodeId;
    if (selected && get().nodes.find((n) => n.id === selected)?.kind === "frame") {
      frameIdSet.add(selected);
    }
    const frames = [...frameIdSet]
      .map((id) => get().nodes.find((n) => n.id === id))
      .filter(Boolean)
      .map((n) => ({ id: n!.id, name: n!.name }));
    if (!trimmed && elements.length === 0 && frames.length === 0) return;

    const agentId = get().preferredAgent;
    const agent = getAgentApp(agentId);
    const packet: AgentHandoffPacket = {
      v: 1,
      kind: "frontendengineer-chat-handoff",
      agent: agentId,
      text: trimmed,
      elements: elements.map((e) => ({
        id: e.id,
        tag: e.tag,
        domPath: e.domPath,
        outerHtmlSnippet: e.outerHtmlSnippet,
        textContent: e.textContent,
        classes: e.classes,
      })),
      frames,
      at: Date.now(),
    };
    const handoffPrompt = buildHandoffPrompt(packet);

    const userMsg: ChatMessage = {
      id: uid("msg"),
      role: "user",
      text: trimmed || "(context only)",
      elements: elements.length ? elements : undefined,
      frames: frames.length ? frames : undefined,
      at: Date.now(),
    };

    let assistantText: string;
    if (agentId === "stub") {
      assistantText = [
        `Local stub (no MCP agent selected).`,
        `Context: ${elements.length} element(s), ${frames.length} frame(s).`,
        "",
        handoffPrompt,
      ].join("\n");
    } else {
      assistantText = [
        `Handed off to ${agent.id} via MCP path.`,
        `Config: ${agent.configPath}`,
        agent.cliHint ? `CLI: ${agent.cliHint}` : "",
        "",
        "Prompt copied to clipboard when permitted. Paste into your agent, or run `frontendengineer mcp` so it can list_pending_tasks.",
        "",
        "—— prompt ——",
        handoffPrompt,
      ]
        .filter(Boolean)
        .join("\n");
      void navigator.clipboard?.writeText(handoffPrompt).catch(() => undefined);
      window.dispatchEvent(
        new CustomEvent("fe-editor-agent-handoff", {
          detail: { packet, prompt: handoffPrompt, snippet: agent.snippet() },
        }),
      );
    }

    const assistantMsg: ChatMessage = {
      id: uid("msg"),
      role: "assistant",
      text: assistantText,
      at: Date.now() + 1,
    };

    set({
      chatMessages: [...get().chatMessages, userMsg, assistantMsg],
      chatOpen: true,
      inlineDraft: fromInline ? "" : get().inlineDraft,
      inlineOpen: fromInline ? false : get().inlineOpen,
    });
  },
  setCurrentPage: (id) => set({ currentPageId: id }),
  openFile: (path) => {
    const tabs = get().codeTabs.includes(path) ? get().codeTabs : [...get().codeTabs, path];
    set({
      codeTabs: tabs,
      activeCodePath: path,
      leftPanel: "code",
      leftLocked: true,
      ...(get().leftPanelWidth < 420 ? { leftPanelWidth: 480 } : {}),
    });
  },
  closeFile: (path) => {
    const tabs = get().codeTabs.filter((p) => p !== path);
    set({
      codeTabs: tabs,
      activeCodePath:
        get().activeCodePath === path ? tabs[tabs.length - 1] ?? null : get().activeCodePath,
    });
  },
  updateCode: (path, content) => {
    set({
      codeBuffers: {
        ...get().codeBuffers,
        [path]: { content, dirty: true },
      },
    });
  },
  saveCode: (path) => {
    const p = path ?? get().activeCodePath;
    if (!p) return;
    const buf = get().codeBuffers[p];
    if (!buf) return;
    window.dispatchEvent(
      new CustomEvent("fe-editor-save-file", { detail: { path: p, content: buf.content } }),
    );
    set({
      codeBuffers: { ...get().codeBuffers, [p]: { ...buf, dirty: false } },
    });
  },
  pushHistory: () => {
    const snap = snapshot(get().nodes);
    set({ historyPast: [...get().historyPast, snap].slice(-50), historyFuture: [] });
  },
  undo: () => {
    const synced = get().undoSynced();
    if (synced) return;
    const past = [...get().historyPast];
    const prev = past.pop();
    if (!prev) return;
    set({
      historyPast: past,
      historyFuture: [snapshot(get().nodes), ...get().historyFuture],
      nodes: JSON.parse(prev) as CanvasNode[],
    });
  },
  redo: () => {
    const [next, ...rest] = get().historyFuture;
    if (!next) return;
    set({
      historyFuture: rest,
      historyPast: [...get().historyPast, snapshot(get().nodes)],
      nodes: JSON.parse(next) as CanvasNode[],
    });
  },
  beginDraw: (kind, x, y) => set({ drawing: { kind, x0: x, y0: y, x1: x, y1: y } }),
  updateDraw: (x, y) => {
    const d = get().drawing;
    if (!d) return;
    set({ drawing: { ...d, x1: x, y1: y } });
  },
  endDraw: () => {
    const d = get().drawing;
    if (!d) return;
    const x = Math.min(d.x0, d.x1);
    const y = Math.min(d.y0, d.y1);
    const width = Math.abs(d.x1 - d.x0);
    const height = Math.abs(d.y1 - d.y0);
    set({ drawing: null });

    // Onlook: only frame/artifact are rubber-band drawn; tiny gesture = click-place default size.
    if (d.kind === "frame" || d.kind === "artifact") {
      const clickPlace = width < 8 && height < 8;
      get().addNode({
        id: uid(d.kind),
        kind: d.kind,
        name:
          d.kind === "artifact"
            ? `Artifact ${get().nodes.filter((n) => n.kind === "artifact").length + 1}`
            : "Browser",
        x: clickPlace ? d.x0 : x,
        y: clickPlace ? d.y0 : y,
        width: clickPlace ? (d.kind === "frame" ? 820 : 280) : Math.max(40, width),
        height: clickPlace ? (d.kind === "frame" ? 480 : 180) : Math.max(24, height),
      });
      set({ tool: "select" });
      return;
    }

    // Text / image should not use rubber-band (see placeTextAt / placeImageAt).
    if (d.kind === "text") {
      get().placeTextAt(d.x0, d.y0);
      return;
    }
    if (d.kind === "image") {
      get().placeImageAt(d.x0, d.y0);
    }
  },
  placeTextAt: (x, y) => {
    // Prefer inserting a real <p> into a Browser frame (Webflow-like). Floating
    // canvas text nodes previously covered the frame and felt like a black-out.
    const frames = get().nodes.filter((n) => n.kind === "frame");
    const hit =
      frames.find((f) => {
        const w = f.width > 0 ? f.width : 820;
        return x >= f.x && x <= f.x + w && y >= f.y && y <= f.y + f.height;
      }) ??
      (get().selectedNodeId
        ? frames.find((f) => f.id === get().selectedNodeId)
        : undefined) ??
      frames[0];
    if (hit) {
      const elId = `el-${Math.random().toString(36).slice(2, 9)}`;
      const localX = Math.max(12, x - hit.x);
      const localY = Math.max(12, y - hit.y);
      window.dispatchEvent(
        new CustomEvent("fe-component-insert", {
          detail: {
            frameId: hit.id,
            html: `<p data-fe-id="${elId}" style="margin:0;max-width:28rem;font:500 1rem/1.5 system-ui,sans-serif;color:#18181b">Inspiration</p>`,
            point: { x: localX, y: localY },
          },
        }),
      );
      set({
        tool: "select",
        selectedNodeId: hit.id,
        inlineOpen: false,
        inlineExpanded: false,
      });
      return;
    }
    const id = uid("text");
    get().addNode({
      id,
      kind: "text",
      name: "text",
      x,
      y,
      width: 160,
      height: 32,
      text: "Inspiration",
    });
    set({
      tool: "select",
      selectedNodeId: id,
      selectedDom: null,
      elementSelections: [],
      inlineOpen: false,
      inlineExpanded: false,
    });
  },
  placeImageAt: (x, y, src) => {
    get().addNode({
      id: uid("image"),
      kind: "image",
      name: "image",
      x,
      y,
      width: 200,
      height: 140,
      src,
    });
    set({ tool: "select" });
  },
  resetCamera: () => set({ scale: 0.75, pan: { x: 120, y: 80 } }),

  setViewport: (v, opts) => {
    const width = Math.round(Math.min(3840, Math.max(240, v)));
    if (!Number.isFinite(width)) return;
    if (opts?.height != null) {
      const h = Math.round(Math.min(4000, Math.max(120, opts.height)));
      set({
        viewport: width,
        nodes: get().nodes.map((n) => (n.kind === "frame" ? { ...n, height: h } : n)),
      });
      return;
    }
    set({ viewport: width });
  },
  setConnection: (c) => set({ connection: c }),
  setFreshness: (f) => set({ freshness: f }),
  setFollowViewport: (on) => set({ followViewport: on }),
  setPluginDataProbeOk: (ok) => set({ pluginDataProbeOk: ok }),
  setQualityReportOpen: (open) => set({ qualityReportOpen: open }),
  setChangesetOpen: (open) => set({ changesetOpen: open }),
  appendChangeset: (entry) =>
    // Standing increment only — do not auto-open the changeset dialog (user opens it).
    set({ changeset: [...get().changeset, entry] }),
  clearChangeset: () => set({ changeset: [], changesetOpen: false }),
  enqueuePendingWrite: (entry) => {
    set({ pendingWrites: [...get().pendingWrites, entry] });
    try {
      sessionStorage.setItem("fe-pending-writes", JSON.stringify(get().pendingWrites));
    } catch {
      /* ignore */
    }
  },
  flushPendingWrites: () => {
    const pending = get().pendingWrites;
    set({ pendingWrites: [] });
    try {
      sessionStorage.removeItem("fe-pending-writes");
    } catch {
      /* ignore */
    }
    return pending;
  },
  pushUndoSync: (entry) =>
    set({ undoSyncStack: [...get().undoSyncStack, entry].slice(-100) }),
  undoSynced: () => {
    const stack = [...get().undoSyncStack];
    const last = stack.pop();
    if (!last) return null;
    set({ undoSyncStack: stack });
    if (last.pushed) {
      const reverse: UndoSyncEntry = {
        ...last,
        id: uid("undo"),
        origin: "undo",
        previousValue: last.nextValue,
        nextValue: last.previousValue,
      };
      if (get().connection === "plugin-closed") {
        get().enqueuePendingWrite(reverse);
      } else if (!last.contractField) {
        get().enqueueConfirm({
          id: reverse.id,
          summary: `Undo ${last.field} on ${last.shapeId}`,
          payload: reverse,
        });
      } else {
        window.dispatchEvent(
          new CustomEvent("fe-sync-write", {
            detail: { ...reverse, origin: "undo" },
          }),
        );
      }
      get().appendChangeset({
        id: uid("cs"),
        kind: "undo",
        summary: `Undo ${last.field}`,
        paths: ["annotations.json"],
        at: Date.now(),
      });
    }
    return last;
  },
  setRenderRoot: (root) => set({ renderRoot: root }),
  setFrameOutline: (rows) => set({ frameOutline: rows }),
  setRegisteredComponents: (list) => set({ registeredComponents: list }),
  jumpToCode: (path, startLine, endLine) => {
    get().openFile(path);
    set({ codeHighlightRange: { path, startLine, endLine } });
  },
  setSelectionZones: (z) => set({ selectionZones: z }),
  enqueueConfirm: (item) => set({ confirmQueue: [...get().confirmQueue, item] }),
  resolveConfirm: (id, accept) => {
    const item = get().confirmQueue.find((c) => c.id === id);
    const rest = get().confirmQueue.filter((c) => c.id !== id);
    set({ confirmQueue: rest });
    if (accept && item) {
      window.dispatchEvent(new CustomEvent("fe-confirm-accept", { detail: item }));
    }
  },
  markPulled: () => set({ lastPullAt: Date.now() }),
  setAssociatedIds: (ids) => set({ associatedIds: ids }),
  setTemplatePicker: (s) => set({ templatePicker: s }),
  setBackupMismatches: (m) => set({ backupMismatches: m }),
  resolveBackupMismatch: (shapeId, side) => {
    const hit = get().backupMismatches.find((m) => m.shapeId === shapeId);
    if (!hit) return;
    const chosen = side === "backup" ? hit.backup : hit.pluginData;
    window.dispatchEvent(
      new CustomEvent("fe-backup-restore", {
        detail: { shapeId, side, annotation: chosen },
      }),
    );
    get().appendChangeset({
      id: uid("cs"),
      kind: "annotate",
      summary: `Restore annotations from ${side} for ${shapeId}`,
      paths: ["annotations.json"],
      at: Date.now(),
    });
    set({
      backupMismatches: get().backupMismatches.filter((m) => m.shapeId !== shapeId),
    });
  },
  setAssetsView: (v) => set({ assetsView: v }),
  hydratePendingWrites: () => {
    try {
      const raw = sessionStorage.getItem("fe-pending-writes");
      if (!raw) return;
      const list = JSON.parse(raw) as UndoSyncEntry[];
      if (Array.isArray(list) && list.length > 0) {
        set({ pendingWrites: list, connection: "plugin-closed" });
      }
    } catch {
      /* ignore */
    }
  },
}));

export function listProjectFiles(): ProjectFile[] {
  return flattenFiles(FILE_TREE).filter((f) => f.kind === "file");
}
